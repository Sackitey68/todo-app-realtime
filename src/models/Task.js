const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    due_date: {
      type: Date,
      required: [true, 'Due date is required'],
      index: true, 
    },
    state: {
      type: String,
      enum: {
        values: ['pending', 'completed', 'deleted', 'overdue'],
        message: 'Invalid task state',
      },
      default: 'pending',
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual method to check if a task is overdue
taskSchema.virtual('isOverdue').get(function () {
  return (
    this.state === 'pending' &&
    this.due_date &&
    new Date(this.due_date) < new Date()
  );
});

// Instance method to mark task as overdue
taskSchema.methods.markAsOverdue = function () {
  if (this.state === 'pending' && new Date(this.due_date) < new Date()) {
    this.state = 'overdue';
    return true;
  }
  return false;
};

// Instance method to mark task as completed
taskSchema.methods.markAsCompleted = function () {
  if (this.state !== 'deleted') {
    this.state = 'completed';
    return true;
  }
  return false;
};

// Instance method to soft-delete task
taskSchema.methods.softDelete = function () {
  this.state = 'deleted';
  return true;
};

// Ensure virtuals are included in JSON responses
taskSchema.set('toJSON', { virtuals: true });
taskSchema.set('toObject', { virtuals: true });

// Compound index for efficient user task queries
taskSchema.index({ user: 1, state: 1 });
taskSchema.index({ due_date: 1, state: 1 });

module.exports = mongoose.model('Task', taskSchema);