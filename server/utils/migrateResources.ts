import { Resource, ExamType } from "../models/Resource.js";
import { isDBConnected } from "../config/db.js";

/**
 * Idempotent migration helper for existing MongoDB Resource documents.
 * Safely backfills new v2 fields only where they are missing, preserving all existing data.
 */
export async function migrateExistingResources(): Promise<void> {
  if (!isDBConnected()) return;

  try {
    const [
      statusRes,
      downloadsRes,
      viewsRes,
      ratingSumRes,
      ratingCountRes,
      tagsRes,
    ] = await Promise.all([
      Resource.updateMany(
        { status: { $exists: false } },
        { $set: { status: "approved" } },
      ),
      Resource.updateMany(
        { downloads: { $exists: false } },
        { $set: { downloads: 0 } },
      ),
      Resource.updateMany(
        { views: { $exists: false } },
        { $set: { views: 0 } },
      ),
      Resource.updateMany(
        { ratingSum: { $exists: false } },
        { $set: { ratingSum: 0 } },
      ),
      Resource.updateMany(
        { ratingCount: { $exists: false } },
        { $set: { ratingCount: 0 } },
      ),
      Resource.updateMany(
        { tags: { $exists: false } },
        { $set: { tags: [] } },
      ),
    ]);

    // Infer examType for legacy documents missing examType
    const missingExamType = await Resource.find({
      examType: { $exists: false },
    })
      .select("_id title category")
      .lean();

    if (missingExamType.length > 0) {
      const bulkOps = missingExamType.map((doc) => {
        const titleLower = (doc.title || "").toLowerCase();
        let inferred: ExamType = "Other";
        if (doc.category === "Lecture Notes" || doc.category === "Syllabus") {
          inferred = "Notes";
        } else if (doc.category === "Lab Manual") {
          inferred = "Lab";
        } else if (titleLower.includes("mid-sem") || titleLower.includes("midsem") || titleLower.includes("mid term")) {
          inferred = "Mid-Sem";
        } else if (titleLower.includes("end-sem") || titleLower.includes("endsem") || titleLower.includes("end term")) {
          inferred = "End-Sem";
        } else if (titleLower.includes("quiz")) {
          inferred = "Quiz";
        } else if (doc.category === "PYQ") {
          inferred = "End-Sem";
        }

        return {
          updateOne: {
            filter: { _id: doc._id, examType: { $exists: false } },
            update: { $set: { examType: inferred } },
          },
        };
      });

      await Resource.bulkWrite(bulkOps);
    }

    const totalModified =
      statusRes.modifiedCount +
      downloadsRes.modifiedCount +
      viewsRes.modifiedCount +
      ratingSumRes.modifiedCount +
      ratingCountRes.modifiedCount +
      tagsRes.modifiedCount +
      missingExamType.length;

    if (totalModified > 0) {
      console.log(`[Migration] Backfilled v2 defaults on ${totalModified} resource field updates.`);
    }
  } catch (err) {
    console.warn("[Migration] Non-fatal warning during resource migration:", err);
  }
}
