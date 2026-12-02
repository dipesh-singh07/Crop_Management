const mongoose = require('mongoose');

const ActivitySchema = new mongoose.Schema(
  {

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Activity must be associated with a user'],
      index: true
    },

    crop: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Crop',
      required: [true, 'Activity must be linked to a specific crop'],
      index: true
    },

    title: {
      type: String,
      trim: true,
      default: ''
    },

    category: {
      type: String,
      enum: ['seeds', 'irrigation', 'fertilizer', 'labour', 'pest-control', 'machinery', 'other'],
      default: 'other',
      index: true
    },

    type: {
      type: String,
      required: [true, 'Please specify the activity type'],
      enum: {
        values: [
          'irrigation',
          'fertilizer',
          'pest-control',
          'land-preparation',
          'seed-treatment',
          'sowing',
          'weed-management',
          'harvest',
          'other'
        ],
        message: '{VALUE} is not a supported activity type'
      },
      index: true
    },

    stage: {
      type: String,
      trim: true,
      default: 'General'
    },

    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: ''
    },

    quantity: {
      type: Number,
      default: 0,
      min: [0, 'Quantity cannot be negative']
    },

    unit: {
      type: String,
      trim: true,
      default: ''
    },

    scheduledDate: {
      type: Date,
      default: Date.now
    },

    date: {
      type: Date,
      default: Date.now
    },

    status: {
      type: String,
      enum: {
        values: ['pending', 'completed', 'skipped'],
        message: '{VALUE} is not a valid status. Choose pending, completed, or skipped.'
      },
      default: 'pending',
      index: true
    },

    estimatedCost: {
      type: Number,
      default: 0,
      min: [0, 'Estimated cost cannot be negative']
    },

    actualCost: {
      type: Number,
      default: 0,
      min: [0, 'Actual cost cannot be negative']
    },

    cost: {
      type: Number,
      default: 0,
      min: [0, 'Cost cannot be negative']
    },

    isSelected: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const TYPE_TO_CATEGORY = {
  irrigation: 'irrigation',
  fertilizer: 'fertilizer',
  'pest-control': 'pest-control',
  'land-preparation': 'machinery',
  'seed-treatment': 'seeds',
  sowing: 'seeds',
  'weed-management': 'labour',
  harvest: 'labour',
  other: 'other'
};

ActivitySchema.pre('save', function (next) {
  if (!this.title && this.type) {
    this.title = this.type
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  if ((!this.category || this.category === 'other') && this.type && TYPE_TO_CATEGORY[this.type]) {
    this.category = TYPE_TO_CATEGORY[this.type];
  }
  if (this.isModified('actualCost') && !this.isModified('cost')) {
    this.cost = this.actualCost;
  } else if (this.isModified('cost') && !this.isModified('actualCost')) {
    this.actualCost = this.cost;
  } else if (this.isNew && this.cost && !this.actualCost) {
    this.actualCost = this.cost;
  } else if (this.isNew && this.actualCost && !this.cost) {
    this.cost = this.actualCost;
  }
  next();
});

ActivitySchema.index({ crop: 1, scheduledDate: 1 });
ActivitySchema.index({ user: 1, status: 1, scheduledDate: 1 });
ActivitySchema.index({ user: 1, date: -1 });

module.exports = mongoose.model('Activity', ActivitySchema);
