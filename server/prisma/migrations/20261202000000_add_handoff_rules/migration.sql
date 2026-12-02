-- CreateTable
CREATE TABLE "HandoffRule" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "phrases" TEXT[],

    CONSTRAINT "HandoffRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HandoffRule_tenantId_idx" ON "HandoffRule"("tenantId");

-- AddForeignKey
ALTER TABLE "HandoffRule" ADD CONSTRAINT "HandoffRule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

