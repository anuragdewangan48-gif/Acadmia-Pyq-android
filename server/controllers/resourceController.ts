import { Request, Response } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import {
  Resource,
  RESOURCE_CATEGORIES,
  ResourceCategory,
  AcademicBranch,
  ACADEMIC_BRANCHES,
  ExamType,
  EXAM_TYPES,
  ResourceStatus,
  RESOURCE_STATUSES,
} from '../models/Resource.js';
import { User } from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  mapSupabaseResource,
  uploadLocalFileToSupabase,
  isUuid,
} from '../config/supabase.js';
import {
  ensureSeedDocumentsExist,
  generateAcademicDocumentHtml,
} from '../utils/documentGenerator.js';

// Pre-populate sample documents in uploads directory
ensureSeedDocumentsExist();

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Demonstration sample data used as fallback when an external MongoDB instance
 * is not yet connected in the current runtime environment.
 */
interface FallbackResource {
  _id: string;
  title: string;
  subjectCode?: string;
  semester: number;
  branch: AcademicBranch;
  category: ResourceCategory;
  examType?: ExamType;
  courseType?: string;
  year?: number;
  fileUrl: string;
  fileSize?: number;
  tags?: string[];
  status?: ResourceStatus;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
    role: 'student' | 'admin';
    department: string;
    semester: number;
  };
  upvotes: number;
  downloads: number;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

const INITIAL_SEED_RESOURCES: FallbackResource[] = [
  // --- CSE (Computer Science & Engineering) Resources ---
  {
    _id: 'res-seed-1',
    title: 'Operating Systems End-Sem Solved PYQ 2024 (Paging, LRU, Deadlocks & Synchronization)',
    subjectCode: 'CS301',
    semester: 5,
    branch: 'CSE',
    category: 'PYQ',
    examType: 'End-Sem',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/OS-EndSem-2024-Solved-PYQ.html',
    tags: ['OS', 'Paging', 'Deadlocks', 'Solved'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 5,
    },
    upvotes: 42,
    downloads: 128,
    views: 310,
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(Date.now() - 86400000 * 3),
  },
  {
    _id: 'res-seed-2',
    title: 'Master Theorem, Recurrence Relations & Asymptotic Complexity Cheat-Sheet',
    subjectCode: 'CS201',
    semester: 3,
    branch: 'CSE',
    category: 'Lecture Notes',
    examType: 'Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Master-Theorem-Algorithms-Notes.html',
    tags: ['Algorithms', 'Cheat-Sheet', 'Complexity'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-1',
      name: 'Rohan Sharma',
      email: 'rohan.s@student.edu',
      role: 'student',
      department: 'Computer Science',
      semester: 3,
    },
    upvotes: 38,
    downloads: 94,
    views: 240,
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    _id: 'res-seed-3',
    title: 'Graph Algorithms Mid-Sem PYQ 2023 (Dijkstra, Bellman-Ford, Kruskal & Prim Minimum Spanning Tree)',
    subjectCode: 'CS201',
    semester: 3,
    branch: 'CSE',
    category: 'PYQ',
    examType: 'Mid-Sem',
    courseType: 'Core Theory',
    year: 2023,
    fileUrl: '/uploads/Graph-Algorithms-MidSem-PYQ.html',
    tags: ['Graphs', 'MST', 'Dijkstra'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Information Technology',
      semester: 3,
    },
    upvotes: 29,
    downloads: 76,
    views: 195,
    createdAt: new Date(Date.now() - 86400000 * 10),
    updatedAt: new Date(Date.now() - 86400000 * 10),
  },
  {
    _id: 'res-seed-4',
    title: 'DBMS End-Term Solved PYQ 2024 (ACID Transactions, 3NF/BCNF Normalization & B+ Trees)',
    subjectCode: 'CS302',
    semester: 4,
    branch: 'CSE',
    category: 'PYQ',
    examType: 'End-Sem',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/DBMS-EndTerm-Solved-PYQ-2024.html',
    tags: ['DBMS', 'SQL', 'Normalization', 'Solved'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-prof-2',
      name: 'Prof. Sarah Jenkins',
      email: 'jenkins@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 4,
    },
    upvotes: 51,
    downloads: 162,
    views: 380,
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-seed-5',
    title: 'Computer Networks Comprehensive PYQ & Viva Questions (TCP vs UDP, Subnetting, OSI Model)',
    subjectCode: 'CS401',
    semester: 6,
    branch: 'CSE',
    category: 'PYQ',
    examType: 'End-Sem',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Computer-Networks-PYQ-ExamGuide.html',
    tags: ['Networks', 'TCP/IP', 'Viva'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Vikram Patel',
      email: 'vikram.p@student.edu',
      role: 'student',
      department: 'Computer Science',
      semester: 6,
    },
    upvotes: 35,
    downloads: 89,
    views: 215,
    createdAt: new Date(Date.now() - 86400000 * 7),
    updatedAt: new Date(Date.now() - 86400000 * 7),
  },
  {
    _id: 'res-seed-6',
    title: 'Unix Shell Scripting, Semaphore IPC & Threads Lab Manual',
    subjectCode: 'CS301',
    semester: 5,
    branch: 'CSE',
    category: 'Lab Manual',
    examType: 'Lab',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/OS-Lab-Manual-Unix-Shell.html',
    tags: ['Unix', 'IPC', 'Threads', 'Lab'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 5,
    },
    upvotes: 21,
    downloads: 54,
    views: 130,
    createdAt: new Date(Date.now() - 86400000 * 12),
    updatedAt: new Date(Date.now() - 86400000 * 12),
  },

  // --- DSAI (Data Science & Artificial Intelligence) Resources ---
  {
    _id: 'res-seed-dsai-1',
    title: 'Deep Learning & Neural Architectures End-Sem Solved PYQ 2024 (Backprop, CNNs, Attention & Transformers)',
    subjectCode: 'AI301',
    semester: 6,
    branch: 'DSAI',
    category: 'PYQ',
    examType: 'End-Sem',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Deep-Learning-Neural-Nets-PYQ.html',
    tags: ['Deep Learning', 'CNN', 'Transformers'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-prof-2',
      name: 'Prof. Sarah Jenkins',
      email: 'jenkins@university.edu',
      role: 'admin',
      department: 'Data Science & AI',
      semester: 6,
    },
    upvotes: 46,
    downloads: 141,
    views: 325,
    createdAt: new Date(Date.now() - 86400000 * 1),
    updatedAt: new Date(Date.now() - 86400000 * 1),
  },
  {
    _id: 'res-seed-dsai-2',
    title: 'Probability, Statistics & Bayesian Inference Lecture Notes for Data Science & AI',
    subjectCode: 'DS201',
    semester: 4,
    branch: 'DSAI',
    category: 'Lecture Notes',
    examType: 'Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Probability-Stats-ML-Notes.html',
    tags: ['Probability', 'Statistics', 'Bayes'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-1',
      name: 'Rohan Sharma',
      email: 'rohan.s@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 4,
    },
    upvotes: 39,
    downloads: 102,
    views: 260,
    createdAt: new Date(Date.now() - 86400000 * 4),
    updatedAt: new Date(Date.now() - 86400000 * 4),
  },
  {
    _id: 'res-seed-dsai-3',
    title: 'Machine Learning & Data Science with PyTorch Lab Manual (PCA, Regression, Gradient Descent)',
    subjectCode: 'DS301',
    semester: 5,
    branch: 'DSAI',
    category: 'Lab Manual',
    examType: 'Lab',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/PyTorch-DataScience-Lab-Manual.html',
    tags: ['PyTorch', 'PCA', 'ML Lab'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 5,
    },
    upvotes: 31,
    downloads: 68,
    views: 170,
    createdAt: new Date(Date.now() - 86400000 * 6),
    updatedAt: new Date(Date.now() - 86400000 * 6),
  },

  // --- ECE (Electronics & Communication Engineering) Resources ---
  {
    _id: 'res-seed-ece-1',
    title: 'Digital Signal Processing (DSP) & Filter Design Solved End-Sem PYQ 2024 (Z-Transform, FFT & IIR/FIR)',
    subjectCode: 'EC302',
    semester: 5,
    branch: 'ECE',
    category: 'PYQ',
    examType: 'End-Sem',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/DSP-Filter-Design-Solved-PYQ.html',
    tags: ['DSP', 'FFT', 'Z-Transform'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Electronics & Communication',
      semester: 5,
    },
    upvotes: 44,
    downloads: 112,
    views: 275,
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-seed-ece-2',
    title: 'Signals & Systems Comprehensive Lecture Notes (Continuous & Discrete Fourier Transforms, LTI Systems)',
    subjectCode: 'EC201',
    semester: 3,
    branch: 'ECE',
    category: 'Lecture Notes',
    examType: 'Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Signals-and-Systems-Notes.html',
    tags: ['Signals', 'Fourier', 'LTI'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 3,
    },
    upvotes: 37,
    downloads: 83,
    views: 205,
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    _id: 'res-seed-ece-3',
    title: 'Microprocessors 8086 & Embedded ARM Microcontroller Architecture Lab Manual',
    subjectCode: 'EC301',
    semester: 5,
    branch: 'ECE',
    category: 'Lab Manual',
    examType: 'Lab',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/Microprocessors-8086-Lab-Manual.html',
    tags: ['8086', 'ARM', 'Microprocessors'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Vikram Patel',
      email: 'vikram.p@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 5,
    },
    upvotes: 26,
    downloads: 61,
    views: 155,
    createdAt: new Date(Date.now() - 86400000 * 9),
    updatedAt: new Date(Date.now() - 86400000 * 9),
  },

  // --- General / First-Year Engineering Resources ---
  {
    _id: 'res-seed-7',
    title: 'Engineering Mathematics III (Fourier Series, Laplace Transforms & Differential Equations Notes)',
    subjectCode: 'MA201',
    semester: 3,
    branch: 'General',
    category: 'Lecture Notes',
    examType: 'Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Engg-Math-Fourier-Laplace-Notes.html',
    tags: ['Math', 'Laplace', 'Fourier'],
    status: 'approved',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electrical & Electronics',
      semester: 3,
    },
    upvotes: 19,
    downloads: 47,
    views: 118,
    createdAt: new Date(Date.now() - 86400000 * 8),
    updatedAt: new Date(Date.now() - 86400000 * 8),
  }
];

let inMemoryResources: FallbackResource[] = [...INITIAL_SEED_RESOURCES];

export function getInMemoryResourcesList(): FallbackResource[] {
  return inMemoryResources;
}

export function deleteInMemoryResourceById(id: string): boolean {
  const initialLength = inMemoryResources.length;
  inMemoryResources = inMemoryResources.filter((r) => r._id !== id);
  return inMemoryResources.length < initialLength;
}

export function resetInMemoryResourcesList(): void {
  inMemoryResources = [...INITIAL_SEED_RESOURCES];
}

/**
 * Intelligent helper to find matching resources based on student doubt / query keywords.
 */
export async function findRelevantResources(options: {
  query: string;
  semester?: number;
  category?: string;
  branch?: string;
  limit?: number;
}): Promise<any[]> {
  const { query, semester, category, branch, limit = 4 } = options;

  const stopWords = new Set([
    'what', 'is', 'are', 'the', 'explain', 'how', 'to', 'for', 'a', 'an',
    'in', 'of', 'and', 'with', 'please', 'me', 'give', 'about', 'need',
    'questions', 'question', 'exam', 'paper', 'university', 'college', 'help',
    'find', 'show', 'provide', 'solve', 'solution', 'i', 'my', 'study', 'studying',
  ]);

  const rawTokens = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  // If live MongoDB is active
  if (isDBConnected()) {
    try {
      const orConditions: any[] = [];
      for (const token of rawTokens) {
        const safeToken = escapeRegex(token);
        orConditions.push({ title: { $regex: safeToken, $options: 'i' } });
        orConditions.push({ courseType: { $regex: safeToken, $options: 'i' } });
        orConditions.push({ category: { $regex: safeToken, $options: 'i' } });
        orConditions.push({ subjectCode: { $regex: safeToken, $options: 'i' } });
      }

      const filter: any = {};
      if (orConditions.length > 0) {
        filter.$or = orConditions;
      }
      if (semester) {
        filter.semester = Number(semester);
      }
      if (category) {
        filter.category = category;
      }
      if (branch && branch.toLowerCase() !== 'all') {
        filter.branch = branch.toUpperCase();
      }

      const docs = await Resource.find(filter)
        .populate('uploadedBy', 'name email department role semester')
        .sort({ upvotes: -1, createdAt: -1 })
        .limit(limit)
        .lean();

      if (docs.length > 0) return docs;

      const fallbackFilter: any = {};
      if (branch && branch.toLowerCase() !== 'all') {
        fallbackFilter.branch = branch.toUpperCase();
      }
      return await Resource.find(fallbackFilter)
        .populate('uploadedBy', 'name email department role semester')
        .sort({ upvotes: -1 })
        .limit(limit)
        .lean();
    } catch (dbErr) {
      console.warn('Error querying MongoDB for AI resources:', dbErr);
    }
  }

  // Fallback in-memory search
  let pool = [...inMemoryResources];

  if (branch && branch.toLowerCase() !== 'all') {
    pool = pool.filter((r) => r.branch === branch.toUpperCase());
  }
  if (semester) {
    const semNum = Number(semester);
    if (!isNaN(semNum)) pool = pool.filter((r) => r.semester === semNum);
  }
  if (category) {
    pool = pool.filter((r) => r.category.toLowerCase() === category.toLowerCase());
  }

  if (rawTokens.length === 0) {
    return pool.sort((a, b) => b.upvotes - a.upvotes).slice(0, limit);
  }

  const scored = pool.map((r) => {
    let score = 0;
    const titleLower = r.title.toLowerCase();
    const catLower = r.category.toLowerCase();
    const typeLower = (r.courseType || '').toLowerCase();
    const codeLower = (r.subjectCode || '').toLowerCase();

    for (const token of rawTokens) {
      if (titleLower.includes(token)) score += 6;
      if (typeLower.includes(token)) score += 3;
      if (catLower.includes(token)) score += 2;
      if (codeLower.includes(token)) score += 5;
    }

    score += (r.upvotes || 0) * 0.05;
    return { resource: r, score };
  });

  const matching = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.resource);

  if (matching.length > 0) {
    return matching.slice(0, limit);
  }

  return pool.sort((a, b) => b.upvotes - a.upvotes).slice(0, limit);
}

/**
 * @desc    Upload resource metadata link or file
 * @route   POST /api/resources
 * @access  Public (or Authenticated User)
 */
export async function uploadResource(req: Request, res: Response): Promise<void> {
  try {
    const {
      title,
      subjectCode,
      semester,
      branch,
      category,
      examType,
      uploadedBy,
      courseType,
      year,
      tags,
      status,
      contributorName,
      contributorEmail,
      contributorDepartment,
    } = req.body;

    let targetFileUrl = req.body.fileUrl ? String(req.body.fileUrl).trim() : '';
    if (req.file) {
      if (isSupabaseConfigured()) {
        const publicUrl = await uploadLocalFileToSupabase(
          req.file.path,
          req.file.filename,
          req.file.mimetype
        );
        targetFileUrl = publicUrl || `/uploads/${req.file.filename}`;
      } else {
        targetFileUrl = `/uploads/${req.file.filename}`;
      }
    }

    if (!title || semester === undefined || !category || !targetFileUrl) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: title, semester, category, and file or fileUrl are mandatory.',
      });
      return;
    }

    if (!RESOURCE_CATEGORIES.includes(category)) {
      res.status(400).json({
        success: false,
        message: `Invalid category: '${category}'. Allowed values are: ${RESOURCE_CATEGORIES.join(', ')}`,
      });
      return;
    }

    const parsedSemester = Number(semester);
    if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
      res.status(400).json({
        success: false,
        message: 'Semester must be a valid number between 1 and 8.',
      });
      return;
    }

    const normalizedBranch: AcademicBranch = (branch && ACADEMIC_BRANCHES.includes(branch.trim().toUpperCase() as AcademicBranch))
      ? (branch.trim().toUpperCase() as AcademicBranch)
      : 'CSE';

    const normalizedExamType: ExamType = (examType && EXAM_TYPES.includes(examType as ExamType))
      ? (examType as ExamType)
      : (category === 'Lecture Notes' || category === 'Syllabus'
          ? 'Notes'
          : category === 'Lab Manual'
            ? 'Lab'
            : 'Other');

    const parsedTags: string[] = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
        ? tags.split(',').map((t) => t.trim()).filter(Boolean)
        : [];

    const formattedSubjectCode = subjectCode ? String(subjectCode).trim().toUpperCase() : '';
    const parsedYear = year ? Number(year) : new Date().getFullYear();
    const validatedCourseType = courseType ? String(courseType).trim() : 'Core Course';
    const fileSize = req.file?.size;
    const normalizedStatus: ResourceStatus =
      status && RESOURCE_STATUSES.includes(status as ResourceStatus)
        ? (status as ResourceStatus)
        : 'approved';

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: inserted, error: sbErr } = await supabase
        .from('resources')
        .insert({
          title: title.trim(),
          subject_code: formattedSubjectCode,
          semester: parsedSemester,
          branch: normalizedBranch,
          category,
          exam_type: normalizedExamType,
          course_type: validatedCourseType,
          year: parsedYear,
          file_url: targetFileUrl,
          file_size: fileSize ?? null,
          tags: parsedTags,
          status: normalizedStatus,
          uploader_name: contributorName?.trim() || 'Student Contributor',
          uploader_role: 'student',
        })
        .select('*')
        .single();

      if (sbErr) throw new Error(sbErr.message);

      res.status(201).json({
        success: true,
        message: 'Resource successfully uploaded to Supabase',
        storage: 'supabase',
        data: mapSupabaseResource(inserted),
      });
      return;
    }

    if (isDBConnected()) {
      let validUploadedBy = uploadedBy;
      if (uploadedBy && !mongoose.Types.ObjectId.isValid(uploadedBy)) {
        res.status(400).json({
          success: false,
          message: 'Invalid uploadedBy ID format. Must be a 24-character hex ObjectId.',
        });
        return;
      }

      if (validUploadedBy) {
        const userExists = await User.findById(validUploadedBy);
        if (!userExists) {
          validUploadedBy = undefined;
        }
      }

      if (!validUploadedBy) {
        const firstUser = await User.findOne();
        if (firstUser) {
          validUploadedBy = firstUser._id;
        }
      }

      const newResource = await Resource.create({
        title: title.trim(),
        subjectCode: formattedSubjectCode,
        semester: parsedSemester,
        branch: normalizedBranch,
        category,
        examType: normalizedExamType,
        courseType: validatedCourseType,
        year: parsedYear,
        fileUrl: targetFileUrl,
        fileSize,
        tags: parsedTags,
        status: normalizedStatus,
        uploadedBy: validUploadedBy,
        upvotes: 0,
        downloads: 0,
        views: 0,
      });

      const populated = await newResource.populate('uploadedBy', 'name email department role semester');

      res.status(201).json({
        success: true,
        message: 'Resource metadata link successfully uploaded',
        storage: 'mongodb',
        data: populated,
      });
      return;
    }

    const newDoc: FallbackResource = {
      _id: new mongoose.Types.ObjectId().toString(),
      title: title.trim(),
      subjectCode: formattedSubjectCode,
      semester: parsedSemester,
      branch: normalizedBranch,
      category,
      examType: normalizedExamType,
      courseType: validatedCourseType,
      year: parsedYear,
      fileUrl: targetFileUrl,
      fileSize,
      tags: parsedTags,
      status: normalizedStatus,
      uploadedBy: {
        _id: typeof uploadedBy === 'string' ? uploadedBy : new mongoose.Types.ObjectId().toString(),
        name: contributorName?.trim() || (typeof uploadedBy === 'object' && uploadedBy?.name) || 'Student Contributor',
        email: contributorEmail?.trim() || (typeof uploadedBy === 'object' && uploadedBy?.email) || 'student@university.edu',
        role: 'student',
        department: contributorDepartment?.trim() || `${normalizedBranch} Engineering`,
        semester: parsedSemester,
      },
      upvotes: 0,
      downloads: 0,
      views: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    inMemoryResources.unshift(newDoc);

    res.status(201).json({
      success: true,
      message: 'Resource metadata link successfully uploaded',
      storage: 'in-memory-preview',
      data: newDoc,
    });
  } catch (error: any) {
    console.error('Error uploading resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload resource metadata link',
      error: error.message,
    });
  }
}

/**
 * @desc    Fetch resources with query filters (branch, semester, subjectCode, category, examType, year, courseType, search)
 * @route   GET /api/resources
 * @query   ?branch=CSE&semester=3&subjectCode=CS201&category=PYQ&examType=Mid-Sem&year=2024&sort=upvotes&search=...
 */
export async function getResources(req: Request, res: Response): Promise<void> {
  try {
    const {
      semester,
      subjectCode,
      category,
      examType,
      branch,
      year,
      courseType,
      status,
      sort,
      search,
      q,
    } = req.query;

    const searchString = (typeof search === 'string' && search.trim() !== '')
      ? search.trim()
      : (typeof q === 'string' && q.trim() !== '' ? q.trim() : '');

    const andConditions: Record<string, any>[] = [];

    // Default public browse to approved or legacy resources without status
    if (status && typeof status === 'string' && status !== 'all') {
      andConditions.push({ status: status.trim() });
    } else if (status !== 'all') {
      andConditions.push({
        $or: [{ status: 'approved' }, { status: { $exists: false } }],
      });
    }

    if (branch && typeof branch === 'string' && branch.trim() !== '' && branch.toLowerCase() !== 'all') {
      andConditions.push({ branch: branch.trim().toUpperCase() });
    }

    if (semester !== undefined && semester !== '') {
      const semNum = Number(semester);
      if (!isNaN(semNum)) {
        andConditions.push({ semester: semNum });
      }
    }

    if (subjectCode && typeof subjectCode === 'string' && subjectCode.trim() !== '') {
      andConditions.push({
        subjectCode: new RegExp(escapeRegex(subjectCode.trim()), 'i'),
      });
    }

    if (category && typeof category === 'string' && category.trim() !== '' && category.toLowerCase() !== 'all') {
      andConditions.push({ category: category.trim() });
    }

    if (examType && typeof examType === 'string' && examType.trim() !== '' && examType.toLowerCase() !== 'all') {
      andConditions.push({ examType: examType.trim() });
    }

    if (year !== undefined && year !== '' && year !== 'all') {
      const yearNum = Number(year);
      if (!isNaN(yearNum)) {
        andConditions.push({ year: yearNum });
      }
    }

    if (courseType && typeof courseType === 'string' && courseType.trim() !== '' && courseType.toLowerCase() !== 'all') {
      andConditions.push({ courseType: courseType.trim() });
    }

    if (searchString) {
      const searchRegex = new RegExp(escapeRegex(searchString), 'i');
      andConditions.push({
        $or: [
          { title: searchRegex },
          { subjectCode: searchRegex },
          { courseType: searchRegex },
          { branch: searchRegex },
          { examType: searchRegex },
          { tags: searchRegex },
        ],
      });
    }

    const filter: Record<string, any> =
      andConditions.length === 1
        ? andConditions[0]
        : andConditions.length > 1
          ? { $and: andConditions }
          : {};

    let sortOptions: any = { createdAt: -1 };
    if (sort === 'upvotes' || sort === 'popular') {
      sortOptions = { upvotes: -1, downloads: -1, createdAt: -1 };
    } else if (sort === 'downloads') {
      sortOptions = { downloads: -1, upvotes: -1, createdAt: -1 };
    } else if (sort === 'year') {
      sortOptions = { year: -1, createdAt: -1 };
    } else if (sort === 'oldest') {
      sortOptions = { createdAt: 1 };
    }

    // 1. Live MongoDB Query Execution
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: inserted, error: sbErr } = await supabase
        .from('resources')
        .insert({
          title: title.trim(),
          subject_code: formattedSubjectCode,
          semester: parsedSemester,
          branch: normalizedBranch,
          category,
          exam_type: normalizedExamType,
          course_type: validatedCourseType,
          year: parsedYear,
          file_url: targetFileUrl,
          file_size: fileSize ?? null,
          tags: parsedTags,
          status: normalizedStatus,
          uploader_name: contributorName?.trim() || 'Student Contributor',
          uploader_role: 'student',
        })
        .select('*')
        .single();

      if (sbErr) throw new Error(sbErr.message);

      res.status(201).json({
        success: true,
        message: 'Resource successfully uploaded to Supabase',
        storage: 'supabase',
        data: mapSupabaseResource(inserted),
      });
      return;
    }

    if (isDBConnected()) {
      const resources = await Resource.find(filter)
        .populate('uploadedBy', 'name email department role semester')
        .sort(sortOptions)
        .lean();

      res.status(200).json({
        success: true,
        count: resources.length,
        filters: filter,
        storage: 'mongodb',
        data: resources,
      });
      return;
    }

    // 2. Fallback in-memory filter execution
    let filtered = [...inMemoryResources];

    if (status && typeof status === 'string' && status !== 'all') {
      filtered = filtered.filter((r) => (r.status || 'approved') === status);
    } else if (status !== 'all') {
      filtered = filtered.filter((r) => !r.status || r.status === 'approved');
    }

    if (branch && typeof branch === 'string' && branch.trim() !== '' && branch.toLowerCase() !== 'all') {
      const b = branch.trim().toUpperCase();
      filtered = filtered.filter((r) => r.branch === b);
    }
    if (semester !== undefined && semester !== '') {
      const semNum = Number(semester);
      if (!isNaN(semNum)) filtered = filtered.filter((r) => r.semester === semNum);
    }
    if (subjectCode && typeof subjectCode === 'string' && subjectCode.trim() !== '') {
      const sc = subjectCode.trim().toUpperCase();
      filtered = filtered.filter((r) => (r.subjectCode || '').toUpperCase().includes(sc));
    }
    if (category && typeof category === 'string' && category.trim() !== '' && category.toLowerCase() !== 'all') {
      filtered = filtered.filter((r) => r.category === category.trim());
    }
    if (examType && typeof examType === 'string' && examType.trim() !== '' && examType.toLowerCase() !== 'all') {
      filtered = filtered.filter((r) => (r.examType || 'Other') === examType.trim());
    }
    if (year !== undefined && year !== '' && year !== 'all') {
      const yearNum = Number(year);
      if (!isNaN(yearNum)) filtered = filtered.filter((r) => r.year === yearNum);
    }
    if (courseType && typeof courseType === 'string' && courseType.trim() !== '' && courseType.toLowerCase() !== 'all') {
      filtered = filtered.filter((r) => (r.courseType || '') === courseType.trim());
    }
    if (searchString) {
      const s = searchString.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(s) ||
          (r.subjectCode && r.subjectCode.toLowerCase().includes(s)) ||
          (r.courseType && r.courseType.toLowerCase().includes(s)) ||
          (r.branch && r.branch.toLowerCase().includes(s)) ||
          (r.examType && r.examType.toLowerCase().includes(s)) ||
          (r.tags && r.tags.some((t) => t.toLowerCase().includes(s)))
      );
    }

    if (sort === 'upvotes' || sort === 'popular') {
      filtered.sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0) || (b.downloads || 0) - (a.downloads || 0));
    } else if (sort === 'downloads') {
      filtered.sort((a, b) => (b.downloads || 0) - (a.downloads || 0) || (b.upvotes || 0) - (a.upvotes || 0));
    } else if (sort === 'year') {
      filtered.sort((a, b) => (b.year || 0) - (a.year || 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sort === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      filters: filter,
      storage: 'in-memory-preview',
      data: filtered,
    });
  } catch (error: any) {
    console.error('Error fetching resources:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve academic resources',
      error: error.message,
    });
  }
}

/**
 * @desc    Upvote a resource by ID
 * @route   PATCH /api/resources/:id/upvote (or POST /api/resources/:id/upvote)
 */
export async function upvoteResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Resource ID parameter is required',
      });
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: inserted, error: sbErr } = await supabase
        .from('resources')
        .insert({
          title: title.trim(),
          subject_code: formattedSubjectCode,
          semester: parsedSemester,
          branch: normalizedBranch,
          category,
          exam_type: normalizedExamType,
          course_type: validatedCourseType,
          year: parsedYear,
          file_url: targetFileUrl,
          file_size: fileSize ?? null,
          tags: parsedTags,
          status: normalizedStatus,
          uploader_name: contributorName?.trim() || 'Student Contributor',
          uploader_role: 'student',
        })
        .select('*')
        .single();

      if (sbErr) throw new Error(sbErr.message);

      res.status(201).json({
        success: true,
        message: 'Resource successfully uploaded to Supabase',
        storage: 'supabase',
        data: mapSupabaseResource(inserted),
      });
      return;
    }

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing, error: fetchErr } = await supabase
        .from('resources')
        .select('*')
        .eq('id', id)
        .single();
      if (fetchErr || !existing) {
        res.status(404).json({ success: false, message: `Resource with ID ${id} not found` });
        return;
      }
      const { data: updated, error: upErr } = await supabase
        .from('resources')
        .update({ upvotes: (existing.upvotes || 0) + 1, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (upErr) throw new Error(upErr.message);
      res.status(200).json({
        success: true,
        message: 'Resource upvoted successfully',
        storage: 'supabase',
        data: mapSupabaseResource(updated),
      });
      return;
    }

    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: 'Invalid Resource ID format',
        });
        return;
      }

      const updatedResource = await Resource.findByIdAndUpdate(
        id,
        { $inc: { upvotes: 1 } },
        { new: true, runValidators: true }
      ).populate('uploadedBy', 'name email department role');

      if (!updatedResource) {
        res.status(404).json({
          success: false,
          message: `Resource with ID ${id} not found`,
        });
        return;
      }

      res.status(200).json({
        success: true,
        message: 'Resource upvoted successfully',
        storage: 'mongodb',
        data: updatedResource,
      });
      return;
    }

    const item = inMemoryResources.find((r) => r._id === id);
    if (!item) {
      res.status(404).json({
        success: false,
        message: `Resource with ID ${id} not found`,
      });
      return;
    }

    item.upvotes += 1;
    item.updatedAt = new Date();

    res.status(200).json({
      success: true,
      message: 'Resource upvoted successfully',
      storage: 'in-memory-preview',
      data: item,
    });
  } catch (error: any) {
    console.error('Error upvoting resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upvote resource',
      error: error.message,
    });
  }
}

/**
 * @desc    Atomically increment downloads counter for a resource
 * @route   PATCH /api/resources/:id/download (or POST)
 */
export async function recordDownload(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID is required' });
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: inserted, error: sbErr } = await supabase
        .from('resources')
        .insert({
          title: title.trim(),
          subject_code: formattedSubjectCode,
          semester: parsedSemester,
          branch: normalizedBranch,
          category,
          exam_type: normalizedExamType,
          course_type: validatedCourseType,
          year: parsedYear,
          file_url: targetFileUrl,
          file_size: fileSize ?? null,
          tags: parsedTags,
          status: normalizedStatus,
          uploader_name: contributorName?.trim() || 'Student Contributor',
          uploader_role: 'student',
        })
        .select('*')
        .single();

      if (sbErr) throw new Error(sbErr.message);

      res.status(201).json({
        success: true,
        message: 'Resource successfully uploaded to Supabase',
        storage: 'supabase',
        data: mapSupabaseResource(inserted),
      });
      return;
    }

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing, error: fetchErr } = await supabase
        .from('resources')
        .select('*')
        .eq('id', id)
        .single();
      if (fetchErr || !existing) {
        res.status(404).json({ success: false, message: `Resource with ID ${id} not found` });
        return;
      }
      const { data: updated, error: upErr } = await supabase
        .from('resources')
        .update({ upvotes: (existing.upvotes || 0) + 1, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (upErr) throw new Error(upErr.message);
      res.status(200).json({
        success: true,
        message: 'Resource upvoted successfully',
        storage: 'supabase',
        data: mapSupabaseResource(updated),
      });
      return;
    }

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing, error: fetchErr } = await supabase
        .from('resources')
        .select('*')
        .eq('id', id)
        .single();
      if (fetchErr || !existing) {
        res.status(404).json({ success: false, message: `Resource with ID ${id} not found` });
        return;
      }
      const { data: updated, error: upErr } = await supabase
        .from('resources')
        .update({ downloads: (existing.downloads || 0) + 1, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .single();
      if (upErr) throw new Error(upErr.message);
      res.status(200).json({ success: true, storage: 'supabase', data: mapSupabaseResource(updated) });
      return;
    }

    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: 'Invalid Resource ID format' });
        return;
      }

      const updated = await Resource.findByIdAndUpdate(
        id,
        { $inc: { downloads: 1 } },
        { new: true }
      ).populate('uploadedBy', 'name email department role');

      if (!updated) {
        res.status(404).json({ success: false, message: `Resource with ID ${id} not found` });
        return;
      }

      res.status(200).json({ success: true, storage: 'mongodb', data: updated });
      return;
    }

    const item = inMemoryResources.find((r) => r._id === id);
    if (!item) {
      res.status(404).json({ success: false, message: `Resource with ID ${id} not found` });
      return;
    }

    item.downloads = (item.downloads || 0) + 1;
    item.updatedAt = new Date();
    res.status(200).json({ success: true, storage: 'in-memory-preview', data: item });
  } catch (error: any) {
    console.error('Error recording download:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record download',
      error: error.message,
    });
  }
}

/**
 * Internal helper to increment views or downloads counter safely
 */
async function incrementCounter(id: string, field: 'downloads' | 'views'): Promise<void> {
  try {
    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: existing } = await supabase.from('resources').select(field).eq('id', id).single();
      if (existing) {
        await supabase.from('resources').update({ [field]: ((existing as any)[field] || 0) + 1 }).eq('id', id);
      }
      return;
    }
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      await Resource.findByIdAndUpdate(id, { $inc: { [field]: 1 } }).exec();
    } else {
      const mem = inMemoryResources.find((r) => r._id === id);
      if (mem) {
        mem[field] = (mem[field] || 0) + 1;
      }
    }
  } catch (err) {
    console.warn(`Non-fatal warning incrementing ${field} for ${id}:`, err);
  }
}

/**
 * Internal helper to stream or redirect academic resource file
 */
async function streamOrRedirectResource(
  req: Request,
  res: Response,
  action: 'download' | 'view'
): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID parameter is required' });
      return;
    }

    let resource: any = null;

    if (isSupabaseConfigured() && isUuid(id)) {
      const supabase = getSupabaseClient()!;
      const { data: row } = await supabase.from('resources').select('*').eq('id', id).single();
      if (row) resource = mapSupabaseResource(row);
    }

    if (!resource && isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      resource = await Resource.findById(id).populate('uploadedBy', 'name email department role semester').lean();
    }

    if (!resource) {
      resource = inMemoryResources.find((r) => r._id === id);
    }

    if (!resource) {
      res.status(404).json({ success: false, message: `Resource with ID '${id}' not found` });
      return;
    }

    // Atomically track view/download
    await incrementCounter(id, action === 'download' ? 'downloads' : 'views');

    const rawUrl: string = resource.fileUrl || '';
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    if (
      rawUrl.startsWith('/uploads/') ||
      rawUrl.startsWith('uploads/') ||
      rawUrl.includes('academic-vault.internal/uploads/')
    ) {
      const filename = path.basename(rawUrl);
      const localFilePath = path.join(uploadsDir, filename);

      if (fs.existsSync(localFilePath)) {
        if (action === 'download') {
          const ext = path.extname(filename) || '';
          const cleanTitle = (resource.title || 'academic_document').replace(/[^a-zA-Z0-9.-]/g, '_');
          const finalDownloadName = cleanTitle.toLowerCase().endsWith(ext.toLowerCase())
            ? cleanTitle
            : `${cleanTitle}${ext}`;
          res.download(localFilePath, finalDownloadName);
        } else {
          const ext = path.extname(filename).toLowerCase();
          if (ext === '.pdf') {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
          } else if (ext === '.html' || ext === '.htm') {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
          } else if (ext === '.txt') {
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          }
          res.sendFile(localFilePath);
        }
        return;
      }

      const uploaderName =
        typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
          ? (resource.uploadedBy as any).name
          : 'Verified Academic Contributor';

      const generatedHtml = generateAcademicDocumentHtml({
        title: resource.title,
        category: resource.category,
        semester: resource.semester,
        year: resource.year,
        courseType: resource.courseType,
        uploadedByName: uploaderName,
      });
      fs.writeFileSync(localFilePath, generatedHtml, 'utf-8');

      if (action === 'download') {
        const safeTitle = resource.title.replace(/[^a-zA-Z0-9.-]/g, '_');
        res.download(localFilePath, `${safeTitle}.html`);
      } else {
        res.sendFile(localFilePath);
      }
      return;
    }

    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      res.redirect(rawUrl);
      return;
    }

    const candidatePath = path.join(uploadsDir, path.basename(rawUrl));
    if (fs.existsSync(candidatePath)) {
      if (action === 'download') {
        res.download(candidatePath);
      } else {
        res.sendFile(candidatePath);
      }
      return;
    }

    const uploaderName =
      typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
        ? (resource.uploadedBy as any).name
        : 'Verified Academic Contributor';

    const fallbackHtml = generateAcademicDocumentHtml({
      title: resource.title,
      category: resource.category,
      semester: resource.semester,
      year: resource.year,
      courseType: resource.courseType,
      uploadedByName: uploaderName,
    });
    res.type('html').send(fallbackHtml);
  } catch (err: any) {
    console.error(`Error in resource ${action}:`, err);
    res.status(500).json({
      success: false,
      message: `Failed to ${action} resource file`,
      error: err.message,
    });
  }
}

/**
 * @desc    Download resource file
 * @route   GET /api/resources/:id/download
 */
export async function downloadResource(req: Request, res: Response): Promise<void> {
  return streamOrRedirectResource(req, res, 'download');
}

/**
 * @desc    View resource file inline
 * @route   GET /api/resources/:id/view
 */
export async function viewResource(req: Request, res: Response): Promise<void> {
  return streamOrRedirectResource(req, res, 'view');
}

/**
 * @desc    Check for potential duplicate resources before uploading
 * @route   GET /api/resources/check-duplicate
 */
export async function checkDuplicateResource(req: Request, res: Response): Promise<void> {
  try {
    const { subjectCode, year, examType, category, semester } = req.query;
    const code = typeof subjectCode === 'string' ? subjectCode.trim().toUpperCase() : '';

    if (!code) {
      res.status(200).json({ success: true, duplicates: [] });
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      const { data: inserted, error: sbErr } = await supabase
        .from('resources')
        .insert({
          title: title.trim(),
          subject_code: formattedSubjectCode,
          semester: parsedSemester,
          branch: normalizedBranch,
          category,
          exam_type: normalizedExamType,
          course_type: validatedCourseType,
          year: parsedYear,
          file_url: targetFileUrl,
          file_size: fileSize ?? null,
          tags: parsedTags,
          status: normalizedStatus,
          uploader_name: contributorName?.trim() || 'Student Contributor',
          uploader_role: 'student',
        })
        .select('*')
        .single();

      if (sbErr) throw new Error(sbErr.message);

      res.status(201).json({
        success: true,
        message: 'Resource successfully uploaded to Supabase',
        storage: 'supabase',
        data: mapSupabaseResource(inserted),
      });
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseClient()!;
      let qb = supabase
        .from('resources')
        .select('id, title, subject_code, semester, year, category, exam_type, branch, status')
        .eq('subject_code', code)
        .neq('status', 'rejected')
        .limit(5);
      if (year && !isNaN(Number(year))) qb = qb.eq('year', Number(year));
      if (semester && !isNaN(Number(semester))) qb = qb.eq('semester', Number(semester));
      if (category && typeof category === 'string') qb = qb.eq('category', category);
      if (examType && typeof examType === 'string' && examType !== 'Other') qb = qb.eq('exam_type', examType);
      const { data: rows } = await qb;
      res.status(200).json({
        success: true,
        duplicates: (rows || []).map((r: any) => ({
          _id: r.id,
          title: r.title,
          subjectCode: r.subject_code,
          semester: r.semester,
          year: r.year,
          category: r.category,
          examType: r.exam_type,
          branch: r.branch,
          status: r.status,
        })),
      });
      return;
    }

    if (isDBConnected()) {
      const filter: Record<string, any> = {
        subjectCode: code,
        status: { $ne: 'rejected' },
      };
      if (year && !isNaN(Number(year))) filter.year = Number(year);
      if (semester && !isNaN(Number(semester))) filter.semester = Number(semester);
      if (category && typeof category === 'string') filter.category = category;
      if (examType && typeof examType === 'string' && examType !== 'Other') filter.examType = examType;

      const matches = await Resource.find(filter)
        .select('_id title subjectCode semester year category examType branch status')
        .limit(5)
        .lean();

      res.status(200).json({ success: true, duplicates: matches });
      return;
    }

    const matches = inMemoryResources
      .filter((r) => {
        if ((r.status || 'approved') === 'rejected') return false;
        if ((r.subjectCode || '').toUpperCase() !== code) return false;
        if (year && !isNaN(Number(year)) && r.year !== Number(year)) return false;
        if (semester && !isNaN(Number(semester)) && r.semester !== Number(semester)) return false;
        if (category && typeof category === 'string' && r.category !== category) return false;
        if (examType && typeof examType === 'string' && examType !== 'Other' && r.examType !== examType) return false;
        return true;
      })
      .slice(0, 5)
      .map((r) => ({
        _id: r._id,
        title: r.title,
        subjectCode: r.subjectCode,
        semester: r.semester,
        year: r.year,
        category: r.category,
        examType: r.examType,
        branch: r.branch,
        status: r.status || 'approved',
      }));

    res.status(200).json({ success: true, duplicates: matches });
  } catch (error: any) {
    console.error('Error checking duplicates:', error);
    res.status(500).json({ success: false, duplicates: [], error: error.message });
  }
}
