-- "manual detail" is now called "added box"
ALTER TABLE "PdfDetail" RENAME COLUMN "isManual" TO "isAdded";

-- added boxes get number keys per file: "1", "2", ... (was "M-xxxxxxxx")
UPDATE "PdfDetail" AS d
SET "outputKey" = n.num::text
FROM (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "conversionId" ORDER BY "outputKey") AS num
  FROM "PdfDetail"
  WHERE "isAdded" = true
) AS n
WHERE d.id = n.id;
