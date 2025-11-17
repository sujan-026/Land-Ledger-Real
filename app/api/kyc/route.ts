import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { setKYCStatusSimulated } from '@/lib/blockchain-simulator'

// GET /api/kyc - Fetch KYC status and documents for a user
export async function GET(request: NextRequest) {
  try {
    
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      )
    }

    // Fetch user KYC status from PostgreSQL
    const userResult = await query(
      'SELECT id, kyc_status FROM "user" WHERE id = $1',
      [userId]
    )

    if (userResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const user = userResult.rows[0]

    // Fetch KYC documents from PostgreSQL
    const documentsResult = await query(
      'SELECT * FROM kyc_documents WHERE user_id = $1 ORDER BY uploaded_at DESC',
      [userId]
    )

    return NextResponse.json({
      success: true,
      kycStatus: user.kyc_status,
      documents: documentsResult.rows || []
    })

  } catch (error) {
    console.error('Error fetching KYC data:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch KYC data',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// POST /api/kyc - Upload KYC document
export async function POST(request: NextRequest) {
  try {
    // Require authentication
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '') || request.cookies.get('auth_token')?.value
    const requestUserId = request.headers.get('x-user-id')
    
    if (!token || !requestUserId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    const formData = await request.formData()
    const userId = formData.get('userId') as string
    const documentType = formData.get('type') as string
    const file = formData.get('file') as File

    if (!userId || !documentType || !file) {
      return NextResponse.json(
        { error: 'userId, type, and file are required' },
        { status: 400 }
      )
    }

    // Security: Ensure user can only upload their own documents
    if (requestUserId !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized. You can only upload your own documents.' },
        { status: 403 }
      )
    }

    // Validate document type
    const validTypes = ['passport', 'driver_license', 'national_id', 'proof_of_address']
    if (!validTypes.includes(documentType)) {
      return NextResponse.json(
        { error: 'Invalid document type' },
        { status: 400 }
      )
    }

    // For now, we'll store the file info without actual file storage
    // Create a placeholder URL based on the file name
    const fileUrl = `/uploads/kyc/${userId}/${documentType}_${Date.now()}_${file.name}`

    // Create document record in PostgreSQL with 'approved' status (auto-approve)
    const docResult = await query(
      `INSERT INTO kyc_documents (
        user_id,
        type,
        file_name,
        file_url,
        status,
        reviewed_at
      ) VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *`,
      [
        userId,
        documentType,
        file.name,
        fileUrl,
        'approved' // Auto-approve the document
      ]
    )

    if (docResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Failed to create document record' },
        { status: 500 }
      )
    }

    // Auto-verify user's KYC status when document is uploaded
    const updateUserResult = await query(
      `UPDATE "user" 
       SET kyc_status = 'verified' 
       WHERE id = $1 AND kyc_status != 'verified'
       RETURNING *`,
      [userId]
    )

    // If user has wallet address, update blockchain KYC status
    if (updateUserResult.rows.length > 0) {
      const user = updateUserResult.rows[0]
      if (user.wallet_address) {
        try {
          await setKYCStatusSimulated(userId, user.wallet_address, true)
        } catch (blockchainError) {
          console.error('Blockchain KYC update failed (non-critical):', blockchainError)
          // Don't fail the request if blockchain update fails
        }
      }
    }

    const document = docResult.rows[0]

    return NextResponse.json({
      success: true,
      document: {
        id: document.id,
        userId: document.user_id,
        type: document.type,
        fileName: document.file_name,
        fileUrl: document.file_url,
        status: document.status,
        uploadedAt: document.uploaded_at
      },
      kycStatus: 'verified' // Return verified status
    }, { status: 201 })

  } catch (error) {
    console.error('Error uploading KYC document:', error)
    return NextResponse.json(
      { 
        error: 'Failed to upload document',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// PUT /api/kyc - Update KYC status (admin only)
export async function PUT(request: NextRequest) {
  try {
    
    const body = await request.json()
    const { userId, status, walletAddress } = body

    if (!userId || !status) {
      return NextResponse.json(
        { error: 'userId and status are required' },
        { status: 400 }
      )
    }

    // Validate status
    const validStatuses = ['pending', 'verified', 'rejected']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }

    // Update user KYC status in PostgreSQL
    const updateResult = await query(
      'UPDATE "user" SET kyc_status = $1 WHERE id = $2 RETURNING *',
      [status, userId]
    )

    if (updateResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const updatedUser = updateResult.rows[0]

    // If status is verified and wallet address is provided, update blockchain
    let blockchainUpdate = null
    if (status === 'verified' && walletAddress) {
      try {
        blockchainUpdate = await setKYCStatusSimulated(updatedUser.id, walletAddress, true)
      } catch (blockchainError) {
        console.error('Blockchain KYC update failed:', blockchainError)
        // Don't fail the request if blockchain update fails
        // The database is updated, blockchain can be synced later
        blockchainUpdate = {
          success: false,
          error: blockchainError instanceof Error ? blockchainError.message : 'Unknown error'
        }
      }
    }

    // If status is rejected, remove KYC verification from blockchain
    if (status === 'rejected' && walletAddress) {
      try {
        blockchainUpdate = await setKYCStatusSimulated(updatedUser.id, walletAddress, false)
      } catch (blockchainError) {
        console.error('Blockchain KYC update failed:', blockchainError)
        blockchainUpdate = {
          success: false,
          error: blockchainError instanceof Error ? blockchainError.message : 'Unknown error'
        }
      }
    }

    return NextResponse.json({
      success: true,
      user: {
        id: updatedUser.id,
        kycStatus: updatedUser.kyc_status
      },
      blockchain: blockchainUpdate
    })

  } catch (error) {
    console.error('Error updating KYC status:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update KYC status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

