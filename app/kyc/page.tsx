'use client'

import React, { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import Header from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { 
  Upload, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock,
  AlertCircle,
  Loader2
} from 'lucide-react'
import { KYCDocument } from '@/types'

export default function KYCPage() {
  const { user, isAuthenticated, updateProfile } = useAuth()
  const [documents, setDocuments] = useState<KYCDocument[]>([])
  const [kycStatus, setKycStatus] = useState<'pending' | 'verified' | 'rejected'>('pending')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [selectedType, setSelectedType] = useState<'passport' | 'driver_license' | 'national_id' | 'proof_of_address'>('passport')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchKYCDocuments()
    } else {
      setLoading(false)
    }
  }, [isAuthenticated, user])

  const fetchKYCDocuments = async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      const userId = user.id
      const token = localStorage.getItem('auth_token') || ''
      const response = await fetch(`/api/kyc?userId=${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-user-id': userId
        }
      })
      const data = await response.json()

      if (response.ok) {
        setKycStatus(data.kycStatus)
        setDocuments(data.documents || [])
      }
    } catch (error) {
      console.error('Error fetching KYC documents:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return
    
    if (!user?.id) {
      alert('Please log in to upload documents')
      return
    }

    try {
      setUploading(true)
      const formData = new FormData()
      const userId = user.id
      formData.append('userId', userId)
      formData.append('type', selectedType)
      formData.append('file', selectedFile)

      const token = localStorage.getItem('auth_token') || ''
      const response = await fetch('/api/kyc', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'x-user-id': userId
        },
        body: formData
      })

      const data = await response.json()

      if (response.ok) {
        // Update KYC status if document was auto-approved
        if (data.kycStatus === 'verified') {
          setKycStatus('verified')
          // Update user profile in auth context to reflect verified status
          if (updateProfile) {
            await updateProfile({ kycStatus: 'verified' })
          }
        }
        await fetchKYCDocuments()
        setSelectedFile(null)
        setSelectedType('passport')
        // Reset file input
        const fileInput = document.getElementById('file-input') as HTMLInputElement
        if (fileInput) fileInput.value = ''
        // Show success message
        if (data.kycStatus === 'verified') {
          alert('Document uploaded and approved! Your KYC status is now verified. You can now buy and sell properties.')
        } else {
          alert('Document uploaded successfully!')
        }
      } else {
        alert(data.error || 'Failed to upload document')
      }
    } catch (error) {
      console.error('Error uploading document:', error)
      alert('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Clock className="h-5 w-5 text-yellow-500" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'text-green-600'
      case 'rejected':
        return 'text-red-600'
      default:
        return 'text-yellow-600'
    }
  }

  // Show login prompt if not authenticated
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardContent className="py-12 text-center">
                <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Authentication Required</h2>
                <p className="text-muted-foreground mb-6">
                  Please log in to access KYC verification
                </p>
                <Button onClick={() => window.location.href = '/'}>
                  Go to Login
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">KYC Verification</h1>
            <p className="text-muted-foreground">
              Complete your Know Your Customer verification to buy or sell properties on LandLedger.
              {(user.userRole === 'seller' || user.userRole === 'both') && (
                <span className="block mt-2 text-sm font-medium text-orange-600">
                  Seller verification: Additional documents may be required for selling properties.
                </span>
              )}
            </p>
          </div>

          {/* Status Card */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Verification Status</CardTitle>
              <CardDescription>Your current KYC verification status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-4">
                {kycStatus === 'verified' && <CheckCircle className="h-8 w-8 text-green-500" />}
                {kycStatus === 'rejected' && <XCircle className="h-8 w-8 text-red-500" />}
                {kycStatus === 'pending' && <Clock className="h-8 w-8 text-yellow-500" />}
                <div>
                  <p className="font-semibold capitalize">{kycStatus}</p>
                  <p className="text-sm text-muted-foreground">
                    {kycStatus === 'verified' && 'You can now buy and sell properties'}
                    {kycStatus === 'rejected' && 'Please upload new documents'}
                    {kycStatus === 'pending' && 'Your documents are under review'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Upload Section */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Upload Documents</CardTitle>
              <CardDescription>Upload required documents for verification</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Document Type</label>
                <select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value as any)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="passport">Passport</option>
                  <option value="driver_license">Driver's License</option>
                  <option value="national_id">National ID</option>
                  <option value="proof_of_address">Proof of Address</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">File</label>
                <Input
                  id="file-input"
                  type="file"
                  onChange={handleFileSelect}
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="cursor-pointer"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Accepted formats: PDF, JPG, PNG (Max 5MB)
                </p>
              </div>

              <Button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full"
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Upload Document
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Documents List */}
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Documents</CardTitle>
              <CardDescription>Your submitted documents and their status</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : documents.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">
                  No documents uploaded yet
                </p>
              ) : (
                <div className="space-y-4">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center space-x-4">
                        <FileText className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="font-medium capitalize">{doc.type.replace('_', ' ')}</p>
                          <p className="text-sm text-muted-foreground">{doc.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            Uploaded: {new Date(doc.uploadedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(doc.status)}
                        <span className={`text-sm font-medium capitalize ${getStatusColor(doc.status)}`}>
                          {doc.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

