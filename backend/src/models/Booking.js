const { Schema, model } = require('mongoose');

const STATUSES = [
  'pending', 'confirmed', 'rejected', 'cancelled', 'shot',
  'selecting', 'editing', 'reviewing', 'approved', 'delivered',
];
const SLOTS = ['morning', 'afternoon', 'evening'];
const LOCATION_TYPES = ['studio', 'outdoor'];

const packageSnapshotSchema = new Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    durationMinutes: { type: Number, required: true },
    includedPhotos: { type: Number, required: true },
    extraPhotoPrice: { type: Number, required: true },
    maxRevisions: { type: Number, required: true },
  },
  { _id: false }
);

const bookingSchema = new Schema(
  {
    code: { type: String, required: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    packageId: { type: Schema.Types.ObjectId, ref: 'Package', required: true },
    packageSnapshot: { type: packageSnapshotSchema, required: true },
    preferredDate: { type: String, required: true }, // YYYY-MM-DD theo giờ Việt Nam
    preferredSlot: { type: String, enum: SLOTS, required: true },
    locationType: { type: String, enum: LOCATION_TYPES, required: true },
    address: { type: String, default: '' },
    peopleCount: { type: Number, required: true, min: 1 },
    customerNote: { type: String, default: '' },
    startAt: { type: Date, default: null },
    endAt: { type: Date, default: null },
    editorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: STATUSES, default: 'pending' },
    extraPhotoCount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    revisionCount: { type: Number, default: 0 },
    closeReason: { type: String, default: '' },
    selectionSubmittedAt: { type: Date, default: null },
    approvedAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
    photoVersion: { type: Number, default: 0 },
    paymentVersion: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_doc, ret) {
        delete ret.id;
        delete ret.photoVersion;
        delete ret.paymentVersion;
        delete ret.__v;
        return ret;
      },
    },
  }
);

bookingSchema.virtual('customer', {
  ref: 'User', localField: 'customerId', foreignField: '_id', justOne: true,
});

bookingSchema.virtual('editor', {
  ref: 'User', localField: 'editorId', foreignField: '_id', justOne: true,
});
bookingSchema.virtual('crew', {
  ref: 'CrewSchedule', localField: '_id', foreignField: 'bookingId',
});

bookingSchema.index({ code: 1 }, { unique: true });
bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ status: 1, createdAt: -1 });
bookingSchema.index({ editorId: 1, status: 1 });

module.exports = model('Booking', bookingSchema);
Object.assign(module.exports, { STATUSES, SLOTS, LOCATION_TYPES });
