CREATE TYPE "Mt5AccountStatus" AS ENUM ('PENDING', 'CONNECTING', 'CONNECTED', 'DISCONNECTED', 'ERROR');

CREATE TABLE "Mt5Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "brokerName" TEXT NOT NULL,
    "serverName" TEXT NOT NULL,
    "loginNumber" TEXT NOT NULL,
    "tradingPasswordEncrypted" TEXT,
    "accountCurrency" TEXT,
    "accountType" TEXT,
    "leverage" INTEGER,
    "balance" DECIMAL(18,8),
    "equity" DECIMAL(18,8),
    "status" "Mt5AccountStatus" NOT NULL DEFAULT 'PENDING',
    "workerId" TEXT,
    "lastConnectedAt" TIMESTAMP(3),
    "lastVerifiedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Mt5Account_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Mt5Account_userId_serverName_loginNumber_key"
ON "Mt5Account"("userId", "serverName", "loginNumber");
CREATE INDEX "Mt5Account_userId_status_idx" ON "Mt5Account"("userId", "status");

ALTER TABLE "Mt5Account"
ADD CONSTRAINT "Mt5Account_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
