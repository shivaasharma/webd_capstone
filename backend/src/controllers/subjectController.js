import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import Progress from '../models/Progress.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils.js';

const visibleFilter = (user) => user.role === 'teacher' ? { $or: [{ owner: user._id }, { teachers: user._id }] } : {};

export const listSubjects = asyncHandler(async (req, res) => {
  const subjects = await Subject.find(visibleFilter(req.user)).sort({ name: 1 }).lean();
  const ids = subjects.map((s) => s._id);
  const [topicCounts, coveredCounts] = await Promise.all([
    Topic.aggregate([{ $match: { subject: { $in: ids } } }, { $group: { _id: '$subject', count: { $sum: 1 } } }]),
    Topic.aggregate([{ $match: { subject: { $in: ids }, coveredAt: { $ne: null } } }, { $group: { _id: '$subject', count: { $sum: 1 } } }]),
  ]);
  const topics = new Map(topicCounts.map((v) => [String(v._id), v.count]));
  const covered = new Map(coveredCounts.map((v) => [String(v._id), v.count]));
  res.json({ subjects: subjects.map((s) => ({ ...s, topicCount: topics.get(String(s._id)) || 0, coveredCount: covered.get(String(s._id)) || 0 })) });
});

export const createSubject = asyncHandler(async (req, res) => {
  const { name, code, description = '' } = req.body;
  const subject = await Subject.create({ name, code, description, owner: req.user._id, teachers: [req.user._id] });
  res.status(201).json({ subject });
});

export const deleteSubject = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.id, ...visibleFilter(req.user) });
  if (!subject) return res.status(404).json({ message: 'Subject not found.' });
  const topicIds = await Topic.find({ subject: subject._id }).distinct('_id');
  await Promise.all([Progress.deleteMany({ topic: { $in: topicIds } }), Topic.deleteMany({ subject: subject._id }), subject.deleteOne()]);
  res.json({ message: 'Subject deleted.' });
});

export const assignTeacher = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) return res.status(404).json({ message: 'Subject not found.' });
  const teacher = await User.findOne({ _id: req.body.teacherId, role: 'teacher' }).select('_id name email');
  if (!teacher) return res.status(404).json({ message: 'Teacher account not found. Promote the account to teacher first.' });
  await Subject.updateOne({ _id: subject._id }, { $addToSet: { teachers: teacher._id } });
  res.json({ message: `${teacher.name} assigned to ${subject.name}.`, teacher });
});

export const listUsers = asyncHandler(async (req, res) => {
  const filter = req.query.role && ['student', 'teacher', 'hod'].includes(req.query.role) ? { role: req.query.role } : {};
  const users = await User.find(filter).select('name email role').sort({ name: 1 }).limit(200).lean();
  res.json({ users: users.map(({ _id, name, email, role }) => ({ id: _id, name, email, role })) });
});

export const listTopics = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.subjectId, ...visibleFilter(req.user) });
  if (!subject) return res.status(404).json({ message: 'Subject not found.' });
  const topics = await Topic.find({ subject: subject._id }).sort({ unit: 1, order: 1, plannedDate: 1 }).lean();
  const progress = req.user.role === 'student' ? await Progress.find({ student: req.user._id, topic: { $in: topics.map((t) => t._id) } }).lean() : [];
  const progressByTopic = new Map(progress.map((p) => [String(p.topic), p]));
  res.json({ subject, topics: topics.map((topic) => ({ ...topic, progress: progressByTopic.get(String(topic._id)) || null })) });
});

export const createTopic = asyncHandler(async (req, res) => {
  const { subject: subjectId, unit, title, description = '', plannedDate, order = 0 } = req.body;
  const subject = await Subject.findOne({ _id: subjectId, ...visibleFilter(req.user) });
  if (!subject) return res.status(404).json({ message: 'Subject not found.' });
  const topic = await Topic.create({ subject: subject._id, unit, title, description, plannedDate, order });
  res.status(201).json({ topic });
});

export const updateTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: 'Topic not found.' });
  const subject = await Subject.findOne({ _id: topic.subject, ...visibleFilter(req.user) });
  if (!subject) return res.status(403).json({ message: 'You are not assigned to this subject.' });
  const fields = ['unit', 'title', 'description', 'plannedDate', 'order'];
  for (const field of fields) if (req.body[field] !== undefined) topic[field] = req.body[field];
  await topic.save();
  res.json({ topic });
});

export const deleteTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.id);
  if (!topic) return res.status(404).json({ message: 'Topic not found.' });
  const subject = await Subject.findOne({ _id: topic.subject, ...visibleFilter(req.user) });
  if (!subject) return res.status(403).json({ message: 'You are not assigned to this subject.' });
  await Progress.deleteMany({ topic: topic._id });
  await topic.deleteOne();
  res.json({ message: 'Topic deleted.' });
});

export const setProgress = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.topicId);
  if (!topic) return res.status(404).json({ message: 'Topic not found.' });
  const { action } = req.body;
  if (!['revised', 'reset'].includes(action)) return res.status(400).json({ message: 'Action must be revised or reset.' });
  const update = { revisedAt: action === 'revised' ? new Date() : null };
  const progress = await Progress.findOneAndUpdate(
    { student: req.user._id, topic: topic._id },
    { $set: update },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  );
  res.json({ progress });
});

export const setCoverage = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.topicId);
  if (!topic) return res.status(404).json({ message: 'Topic not found.' });
  const subject = await Subject.findOne({ _id: topic.subject, ...visibleFilter(req.user) });
  if (!subject) return res.status(403).json({ message: 'You are not assigned to this subject.' });
  const { action } = req.body;
  if (!['covered', 'reset'].includes(action)) return res.status(400).json({ message: 'Action must be covered or reset.' });
  topic.coveredAt = action === 'covered' ? new Date() : null;
  topic.coveredBy = action === 'covered' ? req.user._id : null;
  await topic.save();
  res.json({ topic });
});

export const report = asyncHandler(async (req, res) => {
  const subjectMatch = req.params.subjectId ? { _id: (await Subject.findById(req.params.subjectId))?._id } : {};
  if (req.params.subjectId && !subjectMatch._id) return res.status(404).json({ message: 'Subject not found.' });
  const subjects = await Subject.find({ ...subjectMatch, ...visibleFilter(req.user) }).select('_id name code').lean();
  const ids = subjects.map((s) => s._id);
  const pipeline = [
    { $match: { subject: { $in: ids } } },
    { $lookup: { from: 'progresses', let: { topicId: '$_id' }, pipeline: [{ $match: { $expr: { $and: [{ $eq: ['$topic', '$$topicId'] }, { $eq: ['$student', req.user._id] }] } } }], as: 'progress' } },
    { $unwind: { path: '$progress', preserveNullAndEmptyArrays: true } },
    { $group: { _id: '$subject', total: { $sum: 1 }, covered: { $sum: { $cond: [{ $ne: ['$coveredAt', null] }, 1, 0] } }, revised: { $sum: { $cond: [{ $ne: ['$progress.revisedAt', null] }, 1, 0] } }, behind: { $sum: { $cond: [{ $or: [{ $and: [{ $ne: ['$coveredAt', null] }, { $gt: ['$coveredAt', '$plannedDate'] }] }, { $and: [{ $eq: ['$coveredAt', null] }, { $lt: ['$plannedDate', new Date()] }] }] }, 1, 0] } } } },
    { $project: { _id: 0, subject: '$_id', total: 1, covered: 1, revised: 1, behind: 1, percentage: { $cond: [{ $eq: ['$total', 0] }, 0, { $round: [{ $multiply: [{ $divide: ['$covered', '$total'] }, 100] }, 0] }] } } },
  ];
  const stats = await Topic.aggregate(pipeline);
  const bySubject = new Map(stats.map((s) => [String(s.subject), s]));
  res.json({ report: subjects.map((s) => ({ ...s, ...(bySubject.get(String(s._id)) || { total: 0, covered: 0, revised: 0, behind: 0, percentage: 0 }) })) });
});

export const assignRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!['student', 'teacher', 'hod'].includes(role)) return res.status(400).json({ message: 'Role must be student, teacher or hod.' });
  const user = await User.findByIdAndUpdate(req.params.userId, { role }, { new: true, runValidators: true });
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});
