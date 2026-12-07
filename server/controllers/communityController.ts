import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Comment } from '../models/Comment.js';
import { Report, REPORT_REASONS, ReportReason, ReportStatus } from '../models/Report.js';
import { Resource } from '../models/Resource.js';
import { isDBConnected } from '../config/db.js';
import { getSupabaseClient, isSupabaseConfigured, mapSupabaseResource, isUuid } from '../config/supabase.js';
import { getInMemoryResourcesList } from './resourceController.js';

interface FallbackComment {
  _id: string;
  resourceId: string;
  authorName: string;
  text: string;
  helpfulCount: number;
  createdAt: string;
}

export interface FallbackReport {
  _id: string;
  resourceId: string;
  resourceTitle?: string;
  reason: ReportReason;
  details?: string;
  status: ReportStatus;
  createdAt: string;
}

const inMemoryComments: FallbackComment[] = [
  {
    _id: 'cmt-seed-1',
    resourceId: 'res-seed-1',
    authorName: 'Rohan S.',
    text: 'Q3 on Belady Anomaly & LRU page replacement repeats almost every End-Sem. Focus on the numerical steps!',
    helpfulCount: 14,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    _id: 'cmt-seed-2',
    resourceId: 'res-seed-4',
    authorName: 'Ananya V.',
    text: 'The BCNF decomposition diagram on page 3 is super clean for last-minute revision.',
    helpfulCount: 9,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const inMemoryReports: FallbackReport[] = [];

export function getInMemoryReportsList(): FallbackReport[] {
  return inMemoryReports;
}

export function updateInMemoryReportStatus(id: string, status: ReportStatus): FallbackReport | null {
  const found = inMemoryReports.find((r) => r._id === id);
  if (!found) return null;
  found.status = status;
  return found;
}

/**
 * @desc    Get comments/tips for a resource
 * @route   GET /api/resources/:id/comments
 */
export async function getResourceComments(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID is required' });
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data, error } = await supabase
        .from('resource_comments')
        .select('*')
        .eq('resource_id', id)
        .order('helpful_count', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      res.status(200).json({
        success: true,
        data: (data || []).map((c: any) => ({
          _id: c.id,
          resourceId: c.resource_id,
          authorName: c.author_name,
          text: c.text,
          helpfulCount: c.helpful_count,
          createdAt: c.created_at,
        })),
      });
      return;
    }

    if (isDBConnected()) {
      const comments = await Comment.find({ resourceId: id })
        .sort({ helpfulCount: -1, createdAt: -1 })
        .lean();
      res.status(200).json({ success: true, data: comments });
      return;
    }

    const list = inMemoryComments
      .filter((c) => c.resourceId === id)
      .sort((a, b) => b.helpfulCount - a.helpfulCount || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.status(200).json({ success: true, data: list });
  } catch (error: any) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ success: false, message: 'Failed to load comments', error: error.message });
  }
}

/**
 * @desc    Add a comment/exam tip to a resource
 * @route   POST /api/resources/:id/comments
 */
export async function addResourceComment(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { authorName, text } = req.body;

    if (!id || !text || String(text).trim().length < 2) {
      res.status(400).json({
        success: false,
        message: 'Comment text must be at least 2 characters long.',
      });
      return;
    }

    const cleanAuthor = authorName ? String(authorName).trim().slice(0, 80) : 'Student Contributor';
    const cleanText = String(text).trim().slice(0, 600);

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: c, error } = await supabase
        .from('resource_comments')
        .insert({
          resource_id: id,
          author_name: cleanAuthor || 'Student Contributor',
          text: cleanText,
          helpful_count: 0,
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(201).json({
        success: true,
        data: {
          _id: c.id,
          resourceId: c.resource_id,
          authorName: c.author_name,
          text: c.text,
          helpfulCount: c.helpful_count,
          createdAt: c.created_at,
        },
      });
      return;
    }

    if (isDBConnected()) {
      const created = await Comment.create({
        resourceId: id,
        authorName: cleanAuthor || 'Student Contributor',
        text: cleanText,
        helpfulCount: 0,
      });
      res.status(201).json({ success: true, data: created });
      return;
    }

    const newComment: FallbackComment = {
      _id: `cmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      resourceId: id,
      authorName: cleanAuthor || 'Student Contributor',
      text: cleanText,
      helpfulCount: 0,
      createdAt: new Date().toISOString(),
    };
    inMemoryComments.unshift(newComment);

    res.status(201).json({ success: true, data: newComment });
  } catch (error: any) {
    console.error('Error adding comment:', error);
    res.status(500).json({ success: false, message: 'Failed to post comment', error: error.message });
  }
}

/**
 * @desc    Mark a comment/tip as helpful
 * @route   PATCH /api/resources/:id/comments/:commentId/helpful
 */
export async function markCommentHelpful(req: Request, res: Response): Promise<void> {
  try {
    const { commentId } = req.params;
    if (!commentId) {
      res.status(400).json({ success: false, message: 'Comment ID is required' });
      return;
    }

    if (isSupabaseConfigured() && isUuid(commentId)) {
      const supabase = getSupabaseClient()!;
      const { data: existing } = await supabase.from('resource_comments').select('*').eq('id', commentId).single();
      if (!existing) {
        res.status(404).json({ success: false, message: 'Comment not found' });
        return;
      }
      const { data: c, error } = await supabase
        .from('resource_comments')
        .update({ helpful_count: (existing.helpful_count || 0) + 1 })
        .eq('id', commentId)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(200).json({
        success: true,
        data: {
          _id: c.id,
          resourceId: c.resource_id,
          authorName: c.author_name,
          text: c.text,
          helpfulCount: c.helpful_count,
          createdAt: c.created_at,
        },
      });
      return;
    }

    if (isDBConnected() && mongoose.Types.ObjectId.isValid(commentId)) {
      const updated = await Comment.findByIdAndUpdate(
        commentId,
        { $inc: { helpfulCount: 1 } },
        { new: true }
      );
      if (!updated) {
        res.status(404).json({ success: false, message: 'Comment not found' });
        return;
      }
      res.status(200).json({ success: true, data: updated });
      return;
    }

    const item = inMemoryComments.find((c) => c._id === commentId);
    if (!item) {
      res.status(404).json({ success: false, message: 'Comment not found' });
      return;
    }
    item.helpfulCount += 1;
    res.status(200).json({ success: true, data: item });
  } catch (error: any) {
    console.error('Error marking comment helpful:', error);
    res.status(500).json({ success: false, message: 'Failed to update comment', error: error.message });
  }
}

/**
 * @desc    Rate a resource (1 to 5 stars)
 * @route   PATCH /api/resources/:id/rate
 */
export async function rateResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const rating = Number(req.body?.rating);

    if (!id || isNaN(rating) || rating < 1 || rating > 5) {
      res.status(400).json({
        success: false,
        message: 'A valid rating between 1 and 5 is required.',
      });
      return;
    }

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing } = await supabase.from('resources').select('*').eq('id', id).single();
      if (!existing) {
        res.status(404).json({ success: false, message: 'Resource not found' });
        return;
      }
      const { data: updated, error } = await supabase
        .from('resources')
        .update({
          rating_sum: (existing.rating_sum || 0) + rating,
          rating_count: (existing.rating_count || 0) + 1,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(200).json({ success: true, data: mapSupabaseResource(updated) });
      return;
    }

    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Resource.findByIdAndUpdate(
        id,
        { $inc: { ratingSum: rating, ratingCount: 1 } },
        { new: true }
      ).populate('uploadedBy', 'name email department role semester');

      if (!updated) {
        res.status(404).json({ success: false, message: 'Resource not found' });
        return;
      }
      res.status(200).json({ success: true, data: updated });
      return;
    }

    const memList = getInMemoryResourcesList() as any[];
    const item = memList.find((r) => r._id === id);
    if (!item) {
      res.status(404).json({ success: false, message: 'Resource not found' });
      return;
    }

    item.ratingSum = (item.ratingSum || 0) + rating;
    item.ratingCount = (item.ratingCount || 0) + 1;
    res.status(200).json({ success: true, data: item });
  } catch (error: any) {
    console.error('Error rating resource:', error);
    res.status(500).json({ success: false, message: 'Failed to submit rating', error: error.message });
  }
}

/**
 * @desc    Report a broken link, wrong subject, or issue on a resource
 * @route   POST /api/resources/:id/report
 */
export async function reportResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { reason, details, resourceTitle } = req.body;

    if (!id || !reason || !REPORT_REASONS.includes(reason)) {
      res.status(400).json({
        success: false,
        message: `Valid report reason is required (${REPORT_REASONS.join(', ')}).`,
      });
      return;
    }

    const cleanDetails = details ? String(details).trim().slice(0, 500) : '';
    const cleanTitle = resourceTitle ? String(resourceTitle).trim() : '';

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: rep, error } = await supabase
        .from('resource_reports')
        .insert({
          resource_id: id,
          resource_title: cleanTitle,
          reason,
          details: cleanDetails,
          status: 'open',
        })
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      res.status(201).json({
        success: true,
        message: 'Report submitted. Our moderators will review it shortly.',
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

    if (isDBConnected()) {
      const created = await Report.create({
        resourceId: id,
        resourceTitle: cleanTitle,
        reason,
        details: cleanDetails,
        status: 'open',
      });
      res.status(201).json({
        success: true,
        message: 'Report submitted. Our moderators will review it shortly.',
        data: created,
      });
      return;
    }

    const newReport: FallbackReport = {
      _id: `rep-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      resourceId: id,
      resourceTitle: cleanTitle,
      reason,
      details: cleanDetails,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    inMemoryReports.unshift(newReport);

    res.status(201).json({
      success: true,
      message: 'Report submitted. Our moderators will review it shortly.',
      data: newReport,
    });
  } catch (error: any) {
    console.error('Error reporting resource:', error);
    res.status(500).json({ success: false, message: 'Failed to submit report', error: error.message });
  }
}
