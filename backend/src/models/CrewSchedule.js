const { Schema, model } = require('mongoose');
const { POSITIONS } = require('./User');

const TYPES = ['shoot', 'day_off'];
// Người chỉnh ảnh không chiếm khung giờ chụp nên không phải là vị trí trong ekip.
const CREW_POSITIONS = POSITIONS.filter((p) => p !== 'editor');

const crewScheduleSchema = new Schema(
  {
    staffId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: TYPES, required: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking' }, // Chỉ có với ca chụp.
    position: { type: String, enum: CREW_POSITIONS }, // Chỉ có với ca chụp.
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    note: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

crewScheduleSchema.virtual('staff', {
  ref: 'User', localField: 'staffId', foreignField: '_id', justOne: true,
});
crewScheduleSchema.virtual('booking', {
  ref: 'Booking', localField: 'bookingId', foreignField: '_id', justOne: true,
});

crewScheduleSchema.index({ staffId: 1, startAt: 1, endAt: 1 });
crewScheduleSchema.index({ bookingId: 1 });

module.exports = model('CrewSchedule', crewScheduleSchema);
Object.assign(module.exports, { CREW_POSITIONS });
