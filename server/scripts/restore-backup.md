# Restoring a Nightly Encrypted Backup

Nightly backups from `.github/workflows/backup.yml` are compressed with `gzip` and encrypted with [`age`](https://age-encryption.org/) before being uploaded as GitHub Actions artifacts (retained for 7 days).

## Prerequisites

1. Install `age` and `mongodb-database-tools` (`mongorestore`).
2. Obtain the `age` private key file (e.g. `arv-backup-key.txt`) from the maintainer's password manager/vault.
3. Obtain the encrypted artifact (`arv-mongo-YYYYMMDD-HHMMSS.archive.gz.age`) from GitHub Actions → **Nightly Encrypted MongoDB Backup**.

## Step 1: Decrypt the Archive Locally

```bash
age -d -i arv-backup-key.txt -o restore.archive.gz arv-mongo-YYYYMMDD-HHMMSS.archive.gz.age
```

Verify the decrypted gzip archive is valid before restoring:

```bash
gzip -t restore.archive.gz
```

## Step 2: Restore Into a TEST Database First

Always verify the restore into a **separate test database or test cluster** before touching production:

```bash
mongorestore \
  --uri "$TEST_MONGODB_URI" \
  --archive=restore.archive.gz \
  --gzip \
  --drop \
  --nsFrom="production.*" \
  --nsTo="restore_test.*"
```

Inspect the restored collections in `restore_test` (counts, sample documents, admin accounts, counters) to confirm data integrity.

## Step 3: Restore Production (Only After Test Verification)

```bash
mongorestore \
  --uri "$PROD_MONGODB_URI" \
  --archive=restore.archive.gz \
  --gzip \
  --drop
```

## Step 4: Clean Up Plaintext Files

Remove decrypted archives from your machine immediately after verification:

```bash
rm -f restore.archive.gz
```

## Key Generation Reference (For Initial Setup)

```bash
age-keygen -o arv-backup-key.txt
# Output includes: Public key: age1...
# Store the private key securely offline (NEVER in the repo or GitHub Secrets).
# Add the `age1...` public key to GitHub Actions secret: BACKUP_AGE_PUBLIC_KEY
```
