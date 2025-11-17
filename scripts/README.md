# Property Import Scripts

Scripts for importing properties and managing property images.

## Import Properties from CSV

### Setup

1. Install dependencies:
```bash
npm install
```

2. Ensure your database is running and configured in `lib/db-constants.ts`

### CSV File Format

Create a `properties.csv` file in the root directory with the following columns:

#### Required Columns
- `title` - Property title (string)
- `location` - Property location (string)

#### Optional Columns
- `description` - Property description (text)
- `images` - Comma-separated image URLs (e.g., "url1.jpg,url2.jpg")
- `total_value` - Total property value (numeric, default: 0)
- `token_price` - Price per token (numeric, default: 0)
- `total_tokens` - Total number of tokens (numeric, default: 0)
- `available_tokens` - Available tokens for purchase (numeric, defaults to total_tokens)
- `expected_yield` - Expected annual yield percentage (numeric, default: 0)
- `property_type` - Type of property: `residential`, `commercial`, or `industrial` (default: `residential`)
- `status` - Property status: `active`, `sold_out`, or `coming_soon` (default: `coming_soon`)
- `features` - Comma-separated list of features (e.g., "Pool,Gym,Parking")
- `seller_address` - Wallet address of the seller (string)
- `owner_id` - UUID of the owner user (optional, references user table)

### Usage

```bash
npm run import:properties
```

The script will:
1. Read `properties.csv` from the root directory
2. Parse and validate the data
3. Insert properties into the database
4. Display a summary of successful and failed imports

---

## Download and Store Property Images

This script downloads images from URLs stored in the database and saves them locally in `public/properties/{propertyId}/` folders.

### Usage

```bash
npm run download:images
```

The script will:
1. Fetch all properties with images from the database
2. Download images from URLs to `public/properties/{propertyId}/`
3. Update the database with local paths (`/properties/{propertyId}/image-1.jpg`)
4. Skip properties that already have local images
5. Display a summary of downloads and updates

### Image Storage Structure

Images are stored in the following structure:
```
public/
  properties/
    {propertyId}/
      image-1.jpg
      image-2.jpg
      ...
```

The database will be updated with paths like:
- `/properties/{propertyId}/image-1.jpg`
- `/properties/{propertyId}/image-2.jpg`

These paths are relative to the `public` directory and will be automatically served by Next.js.

### Notes

- The script handles redirects and timeouts gracefully
- Images are skipped if they already exist locally
- Properties with local images are skipped automatically
- Failed downloads don't stop the process - the script continues with other images
- File extensions are detected from URLs or default to `.jpg`
