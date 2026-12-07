import { Request, Response } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import {
  Resource,
  RESOURCE_CATEGORIES,
  ACADEMIC_BRANCHES,
  EXAM_TYPES,
  RESOURCE_STATUSES,
} from '../models/Resource.js';
import { User } from '../models/User.js';
import { Report, ReportStatus } from '../models/Report.js';
import { isDBConnected } from '../config/db.js';
import { getSupabaseClient, isSupabaseConfigured, mapSupabaseResource, isUuid } from '../config/supabase.js';
import {
  getInMemoryResourcesList,
  deleteInMemoryResourceById,
  resetInMemoryResourcesList,
} from './resourceController.js';
import {
  getInMemoryReportsList,
  updateInMemoryReportStatus,
} from './communityController.js';
import { ensureSeedDocumentsExist } from '../utils/documentGenerator.js';

/**
 * @desc    Fetch Administrative Dashboard Metrics and Portal Overview
 * @route   GET /api/admin/stats
 */
export async function getAdminStats(req: Request, res: Response): Promise<void> {
  try {
    let totalResources = 0;
    let totalPYQs = 0;
    let totalLectureNotes = 0;
    let totalLabManuals = 0;
    let totalSyllabus = 0;
    let totalUpvotes = 0;
    let totalDownloads = 0;
    let pendingCount = 0;
    let reportedCount = 0;
    let totalUsers = 0;
    const semesterDistribution: Record<number, number> = {
      1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0, 8: 0,
    };
    const branchDistribution: Record<string, number> = {
      CSE: 0, DSAI: 0, ECE: 0, General: 0,
    };
    const subjectScoreMap: Record<string, { subjectCode: string; count: number; engagement: number }> = {};

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const [{ data: rows }, { count: openRepCount }] = await Promise.all([
        supabase.from('resources').select('category, upvotes, downloads, semester, branch, status, subject_code'),
        supabase.from('resource_reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
      ]);
      const allRows = rows || [];
      totalResources = allRows.length;
      reportedCount = openRepCount || 0;
      for (const r of allRows) {
        if (r.category === 'PYQ') totalPYQs++;
        else if (r.category === 'Lecture Notes') totalLectureNotes++;
        else if (r.category === 'Lab Manual') totalLabManuals++;
        else if (r.category === 'Syllabus') totalSyllabus++;
        if (r.status === 'pending') pendingCount++;
        totalUpvotes += r.upvotes || 0;
        totalDownloads += r.downloads || 0;
        if (r.semester && r.semester >= 1 && r.semester <= 8) {
          semesterDistribution[r.semester] = (semesterDistribution[r.semester] || 0) + 1;
        }
        if (r.branch) branchDistribution[r.branch] = (branchDistribution[r.branch] || 0) + 1;
        if (r.subject_code) {
          const code = String(r.subject_code).toUpperCase();
          if (!subjectScoreMap[code]) subjectScoreMap[code] = { subjectCode: code, count: 0, engagement: 0 };
          subjectScoreMap[code].count += 1;
          subjectScoreMap[code].engagement += (r.downloads || 0) + (r.upvotes || 0) * 2;
        }
      }
    } else if (isDBConnected()) {
      const [resCount, usersCount, openReportsCount, allResources] = await Promise.all([
        Resource.countDocuments(),
        User.countDocuments(),
        Report.countDocuments({ status: 'open' }),
        Resource.find().select('category upvotes downloads semester branch status subjectCode').lean(),
      ]);

      totalResources = resCount;
      totalUsers = usersCount;
      reportedCount = openReportsCount;

      for (const r of allResources) {
        if (r.category === 'PYQ') totalPYQs++;
        else if (r.category === 'Lecture Notes') totalLectureNotes++;
        else if (r.category === 'Lab Manual') totalLabManuals++;
        else if (r.category === 'Syllabus') totalSyllabus++;

        if (r.status === 'pending') pendingCount++;
        totalUpvotes += r.upvotes || 0;
        totalDownloads += r.downloads || 0;

        if (r.semester && r.semester >= 1 && r.semester <= 8) {
          semesterDistribution[r.semester] = (semesterDistribution[r.semester] || 0) + 1;
        }
        if (r.branch) {
          branchDistribution[r.branch] = (branchDistribution[r.branch] || 0) + 1;
        }
        if (r.subjectCode) {
          const code = r.subjectCode.toUpperCase();
          if (!subjectScoreMap[code]) {
            subjectScoreMap[code] = { subjectCode: code, count: 0, engagement: 0 };
          }
          subjectScoreMap[code].count += 1;
          subjectScoreMap[code].engagement += (r.downloads || 0) + (r.upvotes || 0) * 2;
        }
      }
    } else {
      const list = getInMemoryResourcesList();
      totalResources = list.length;
      totalUsers = 4;
      reportedCount = getInMemoryReportsList().filter((rep) => rep.status === 'open').length;

      for (const r of list) {
        if (r.category === 'PYQ') totalPYQs++;
        else if (r.category === 'Lecture Notes') totalLectureNotes++;
        else if (r.category === 'Lab Manual') totalLabManuals++;
        else if (r.category === 'Syllabus') totalSyllabus++;

        if (r.status === 'pending') pendingCount++;
        totalUpvotes += r.upvotes || 0;
        totalDownloads += r.downloads || 0;

        if (r.semester && r.semester >= 1 && r.semester <= 8) {
          semesterDistribution[r.semester] = (semesterDistribution[r.semester] || 0) + 1;
        }
        if (r.branch) {
          branchDistribution[r.branch] = (branchDistribution[r.branch] || 0) + 1;
        }
        if (r.subjectCode) {
          const code = r.subjectCode.toUpperCase();
          if (!subjectScoreMap[code]) {
            subjectScoreMap[code] = { subjectCode: code, count: 0, engagement: 0 };
          }
          subjectScoreMap[code].count += 1;
          subjectScoreMap[code].engagement += (r.downloads || 0) + (r.upvotes || 0) * 2;
        }
      }
    }

    const topSubjects = Object.values(subjectScoreMap)
      .sort((a, b) => b.engagement - a.engagement)
      .slice(0, 5);

    res.status(200).json({
      success: true,
      data: {
        totalResources,
        totalPYQs,
        totalLectureNotes,
        totalLabManuals,
        totalSyllabus,
        totalUpvotes,
        totalDownloads,
        pendingCount,
        reportedCount,
        totalUsers,
        topSubjects,
        semesterDistribution,
        branchDistribution,
        storageEngine: isSupabaseConfigured() ? 'Supabase Postgres + Storage' : isDBConnected() ? 'MongoDB Cluster' : 'In-Memory Cache (Preview)',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to aggregate admin metrics',
      error: error.message,
    });
  }
}

/**
 * @desc    Fetch All Resources for Admin Management Table
 * @route   GET /api/admin/resources
 */
export async function getAdminResources(req: Request, res: Response): Promise<void> {
  try {
    const { category, semester, branch, status, q } = req.query;

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      let qb = supabase.from('resources').select('*').order('created_at', { ascending: false });
      if (category && typeof category === 'string' && category !== 'all') qb = qb.eq('category', category);
      if (semester && !isNaN(Number(semester))) qb = qb.eq('semester', Number(semester));
      if (branch && typeof branch === 'string' && branch !== 'all') qb = qb.eq('branch', branch.toUpperCase());
      if (status && typeof status === 'string' && status !== 'all') qb = qb.eq('status', status);
      if (q && typeof q === 'string') qb = qb.ilike('title', `%${q.trim()}%`);
      const { data: rows, error } = await qb;
      if (error) throw new Error(error.message);
      const mapped = (rows || []).map(mapSupabaseResource);
      res.status(200).json({ success: true, count: mapped.length, storage: 'supabase', data: mapped });
      return;
    }

    if (isDBConnected()) {
      const filter: any = {};
      if (category && typeof category === 'string' && category !== 'all') filter.category = category;
      if (semester && !isNaN(Number(semester))) filter.semester = Number(semester);
      if (branch && typeof branch === 'string' && branch !== 'all') filter.branch = branch.toUpperCase();
      if (status && typeof status === 'string' && status !== 'all') filter.status = status;
      if (q && typeof q === 'string') {
        filter.title = { $regex: q.trim(), $options: 'i' };
      }

      const resources = await Resource.find(filter)
        .populate('uploadedBy', 'name email role department semester')
        .sort({ createdAt: -1 })
        .lean();

      res.status(200).json({
        success: true,
        count: resources.length,
        storage: 'mongodb',
        data: resources,
      });
      return;
    }

    let list = [...getInMemoryResourcesList()];
    if (category && typeof category === 'string' && category !== 'all') {
      list = list.filter((r) => r.category === category);
    }
    if (semester && !isNaN(Number(semester))) {
      list = list.filter((r) => r.semester === Number(semester));
    }
    if (branch && typeof branch === 'string' && branch !== 'all') {
      list = list.filter((r) => r.branch === branch.toUpperCase());
    }
    if (status && typeof status === 'string' && status !== 'all') {
      list = list.filter((r) => (r.status || 'approved') === status);
    }
    if (q && typeof q === 'string') {
      const queryLower = q.toLowerCase().trim();
      list = list.filter((r) => r.title.toLowerCase().includes(queryLower));
    }

    res.status(200).json({
      success: true,
      count: list.length,
      storage: 'in-memory-preview',
      data: list,
    });
  } catch (error: any) {
    console.error('Error fetching admin resources list:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve admin resources',
      error: error.message,
    });
  }
}

/**
 * @desc    Approve, Reject, or Edit Resource Metadata
 * @route   PATCH /api/admin/resources/:id
 */
export async function updateAdminResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { title, subjectCode, branch, semester, category, examType, year, status } = req.body;

    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID is required' });
      return;
    }

    const updates: Record<string, any> = {};
    if (title !== undefined && String(title).trim()) updates.title = String(title).trim();
    if (subjectCode !== undefined) updates.subjectCode = String(subjectCode).trim().toUpperCase();
    if (branch && ACADEMIC_BRANCHES.includes(branch.toUpperCase())) updates.branch = branch.toUpperCase();
    if (semester !== undefined && !isNaN(Number(semester))) updates.semester = Number(semester);
    if (category && RESOURCE_CATEGORIES.includes(category)) updates.category = category;
    if (examType && EXAM_TYPES.includes(examType)) updates.examType = examType;
    if (year !== undefined && !isNaN(Number(year))) updates.year = Number(year);
    if (status && RESOURCE_STATUSES.includes(status)) updates.status = status;

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const sbUpdates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (updates.title !== undefined) sbUpdates.title = updates.title;
      if (updates.subjectCode !== undefined) sbUpdates.subject_code = updates.subjectCode;
      if (updates.branch !== undefined) sbUpdates.branch = updates.branch;
      if (updates.semester !== undefined) sbUpdates.semester = updates.semester;
      if (updates.category !== undefined) sbUpdates.category = updates.category;
      if (updates.examType !== undefined) sbUpdates.exam_type = updates.examType;
      if (updates.year !== undefined) sbUpdates.year = updates.year;
      if (updates.status !== undefined) sbUpdates.status = updates.status;

      const { data: updated, error } = await supabase
        .from('resources')
        .update(sbUpdates)
        .eq('id', id)
        .select('*')
        .single();
      if (error || !updated) {
        res.status(404).json({ success: false, message: 'Resource not found' });
        return;
      }
      res.status(200).json({ success: true, message: 'Resource updated successfully', data: mapSupabaseResource(updated) });
      return;
    }

    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'Invalid Resource ID format' });
        return;
      }

      const updated = await Resource.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true }
      ).populate('uploadedBy', 'name email role department semester');

      if (!updated) {
        res.status(404).json({ success: false, message: 'Resource not found' });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Resource updated successfully',
        data: updated,
      });
      return;
    }

    const list = getInMemoryResourcesList() as any[];
    const item = list.find((r) => r._id === id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Resource not found' });
      return;
    }

    Object.assign(item, updates, { updatedAt: new Date() });
    res.status(200).json({
      success: true,
      message: 'Resource updated successfully',
      data: item,
    });
  } catch (error: any) {
    console.error('Error updating resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update resource',
      error: error.message,
    });
  }
}

/**
 * @desc    List reported resources for admin moderation
 * @route   GET /api/admin/reports
 */
export async function getAdminReports(_req: Request, res: Response): Promise<void> {
  try {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data, error } = await supabase.from('resource_reports').select('*').order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      res.status(200).json({
        success: true,
        data: (data || []).map((rep: any) => ({
          _id: rep.id,
          resourceId: rep.resource_id,
          resourceTitle: rep.resource_title,
          reason: rep.reason,
          details: rep.details,
          status: rep.status,
          createdAt: rep.created_at,
        })),
      });
      return;
    }

    if (isDBConnected()) {
      const reports = await Report.find().sort({ createdAt: -1 }).lean();
      res.status(200).json({ success: true, data: reports });
      return;
    }

    res.status(200).json({ success: true, data: getInMemoryReportsList() });
  } catch (error: any) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ success: false, message: 'Failed to load reports', error: error.message });
  }
}

/**
 * @desc    Resolve or dismiss a report
 * @route   PATCH /api/admin/reports/:id
 */
export async function updateAdminReport(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const status = req.body?.status as ReportStatus;

    if (!id || !['open', 'resolved', 'dismissed'].includes(status)) {
      res.status(400).json({ success: false, message: 'Valid report ID and status are required' });
      return;
    }

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: rep, error } = await supabase
        .from('resource_reports')
        .update({ status })
        .eq('id', id)
        .select('*')
        .single();
      if (error || !rep) {
        res.status(404).json({ success: false, message: 'Report not found' });
        return;
      }
      res.status(200).json({
        success: true,
        data: {
          _id: rep.id,
          resourceId: rep.resource_id,
          resourceTitle: rep.resource_title,
          reason: rep.reason,
          details: rep.details,
          status: rep.status,
          createdAt: rep.created_at,
        },
      });
      return;
    }

    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Report.findByIdAndUpdate(id, { status }, { new: true });
      if (!updated) {
        res.status(404).json({ success: false, message: 'Report not found' });
        return;
      }
      res.status(200).json({ success: true, data: updated });
      return;
    }

    const updatedMem = updateInMemoryReportStatus(id, status);
    if (!updatedMem) {
      res.status(404).json({ success: false, message: 'Report not found' });
      return;
    }
    res.status(200).json({ success: true, data: updatedMem });
  } catch (error: any) {
    console.error('Error updating report:', error);
    res.status(500).json({ success: false, message: 'Failed to update report', error: error.message });
  }
}

/**
 * @desc    Delete or Moderate a Resource by ID
 * @route   DELETE /api/admin/resources/:id
 */
export async function deleteAdminResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Resource ID parameter is required for deletion',
      });
      return;
    }

    let deletedTitle = 'Resource';
    let fileUrlToDelete: string | null = null;

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing } = await supabase.from('resources').select('title').eq('id', id).single();
      if (!existing) {
        res.status(404).json({ success: false, message: `Resource with ID '${id}' not found.` });
        return;
      }
      deletedTitle = existing.title;
      await supabase.from('resources').delete().eq('id', id);
    } else if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: `Invalid Resource ID format: '${id}'`,
        });
        return;
      }

      const resourceToDelete = await Resource.findById(id);
      if (!resourceToDelete) {
        res.status(404).json({
          success: false,
          message: `Resource with ID '${id}' not found in database.`,
        });
        return;
      }

      deletedTitle = resourceToDelete.title;
      fileUrlToDelete = resourceToDelete.fileUrl;
      await Resource.findByIdAndDelete(id);
    } else {
      const currentList = getInMemoryResourcesList();
      const existing = currentList.find((r) => r._id === id);

      if (!existing) {
        res.status(404).json({
          success: false,
          message: `Resource with ID '${id}' not found in in-memory repository.`,
        });
        return;
      }

      deletedTitle = existing.title;
      fileUrlToDelete = existing.fileUrl;
      deleteInMemoryResourceById(id);
    }

    if (fileUrlToDelete && fileUrlToDelete.startsWith('/uploads/')) {
      const filename = path.basename(fileUrlToDelete);
      if (/^\d+-/.test(filename)) {
        const filePath = path.join(process.cwd(), 'uploads', filename);
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (e) {
            console.warn('[Admin Delete] Could not remove file from disk:', e);
          }
        }
      }
    }

    res.status(200).json({
      success: true,
      message: `Resource "${deletedTitle}" was successfully deleted by administrator.`,
      deletedId: id,
      deletedTitle,
    });
  } catch (error: any) {
    console.error('Error deleting resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete resource',
      error: error.message,
    });
  }
}

export async function resetDefaultSeeds(_req: Request, res: Response): Promise<void> {
  try {
    ensureSeedDocumentsExist();
    resetInMemoryResourcesList();
    const count = getInMemoryResourcesList().length;

    res.status(200).json({
      success: true,
      message: 'Demonstration materials and examination PYQs have been restored to initial state.',
      count,
    });
  } catch (error: any) {
    console.error('Error resetting seeds:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to reset repository seeds',
      error: error.message,
    });
  }
}

export async function verifyAdminKey(_req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    message: 'Admin Secret Key verified successfully.',
    role: 'admin',
  });
}
