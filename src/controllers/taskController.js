const Task = require('../models/Task');
const logger = require('../utils/logger');

// @desc    Create a new task
// @route   POST /api/tasks
// @access  Private
exports.createTask = async (req, res, next) => {
  try {
    const { title, description, due_date } = req.body;

    if (!title || !due_date) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a title and due_date'
      });
    }

    const task = await Task.create({
      title,
      description: description || '',
      due_date,
      user: req.user.id 
    });

    logger.success(`Task created`, { taskId: task._id, userId: req.user.id });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task
    });
  } catch (error) {
    logger.error('Create task failed', { error: error.message, userId: req.user.id });
    next(error);
    }
};

// @desc    Get all tasks for the logged-in user
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res, next) => {
  try {
    const { state, sort } = req.query;
    
    // Base query: only fetch tasks belonging to the logged-in user
    const query = { user: req.user.id };

    // Filter by state if provided (e.g., ?state=pending)
    if (state && ['pending', 'completed', 'deleted', 'overdue'].includes(state)) {
      query.state = state;
    } else {
      // By default, don't show deleted tasks unless explicitly requested
      query.state = { $ne: 'deleted' };
    }

    // Sorting logic (default to newest first, or by due_date)
    let sortOption = { createdAt: -1 };
    if (sort === 'due_date_asc') sortOption = { due_date: 1 };
    if (sort === 'due_date_desc') sortOption = { due_date: -1 };

    const tasks = await Task.find(query).sort(sortOption);

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    logger.error('Get tasks failed', { error: error.message, userId: req.user.id });
    next(error);
  }
};

// @desc    Get single task by ID
// @route   GET /api/tasks/:id
// @access  Private
exports.getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to view it'
      });
    }

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    logger.error('Get task by ID failed', { error: error.message, taskId: req.params.id });
    next(error);
  }
};

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res, next) => {
  try {
    const { title, description, due_date, state } = req.body;

    let task = await Task.findOne({ _id: req.params.id, user: req.user.id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to update it'
      });
    }

    // Prevent updating a deleted task
    if (task.state === 'deleted') {
      return res.status(400).json({
        success: false,
        message: 'Cannot update a deleted task'
      });
    }

    // Update fields
    task.title = title || task.title;
    task.description = description !== undefined ? description : task.description;
    task.due_date = due_date || task.due_date;
    
    // Handle state changes (e.g., marking as completed)
    if (state && ['pending', 'completed', 'deleted'].includes(state)) {
      if (state === 'completed') task.markAsCompleted();
      else if (state === 'deleted') task.softDelete();
      else task.state = state;
    }

    await task.save();

    logger.success(`Task updated`, { taskId: task._id, userId: req.user.id });

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task
    });
  } catch (error) {
    logger.error('Update task failed', { error: error.message, taskId: req.params.id });
    next(error);
  }
};

// @desc    Delete a task (Soft Delete)
// @route   DELETE /api/tasks/:id
// @access  Private
exports.deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found or you do not have permission to delete it'
      });
    }

    // Soft delete: change state to 'deleted' instead of removing from DB
    task.softDelete();
    await task.save();

    logger.success(`Task soft-deleted`, { taskId: task._id, userId: req.user.id });

    res.status(200).json({
      success: true,
      message: 'Task moved to deleted state',
      data: task
    });
  } catch (error) {
    logger.error('Delete task failed', { error: error.message, taskId: req.params.id });
    next(error);
  }
};