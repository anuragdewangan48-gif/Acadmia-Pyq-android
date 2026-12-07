import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IComment extends Document {
  resourceId: string;
  authorName: string;
  text: string;
  helpfulCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const CommentSchema = new Schema<IComment>(
  {
    resourceId: {
      type: String,
      required: [true, 'Resource ID is required'],
      index: true,
    },
    authorName: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [80, 'Author name cannot exceed 80 characters'],
      default: 'Anonymous Student',
    },
    text: {
      type: String,
      required: [true, 'Comment text is required'],
      trim: true,
      minlength: [2, 'Comment must be at least 2 characters'],
      maxlength: [600, 'Comment cannot exceed 600 characters'],
    },
    helpfulCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

CommentSchema.index({ resourceId: 1, createdAt: -1 });

export const Comment: Model<IComment> =
  mongoose.models.Comment || mongoose.model<IComment>('Comment', CommentSchema);
