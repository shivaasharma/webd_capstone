import Resource from '../models/Resource.js';
import Subject from '../models/Subject.js';
import Topic from '../models/Topic.js';
import { asyncHandler } from '../utils.js';

const subjectScope = (user) => user.role === 'teacher' ? { $or: [{ owner: user._id }, { teachers: user._id }] } : {};

export const searchOpenBooks = asyncHandler(async (req, res) => {
  const term = String(req.query.q || '').trim();
  if (term.length < 2) return res.status(400).json({ message: 'Enter at least 2 characters to search.' });
  if (term.length > 80) return res.status(400).json({ message: 'Search must be 80 characters or fewer.' });
  const url = new URL('https://en.wikibooks.org/w/api.php');
  url.search = new URLSearchParams({
    action: 'query', generator: 'search', gsrsearch: term, gsrnamespace: '0', gsrlimit: '15',
    prop: 'extracts|info', exintro: '1', explaintext: '1', inprop: 'url', format: 'json', formatversion: '2',
  }).toString();
  let response;
  try { response = await fetch(url, { headers: { 'User-Agent': 'SyllabusTrack/1.0 (open educational resource search)' }, signal: AbortSignal.timeout(10000) }); }
  catch { return res.status(502).json({ message: 'Wikibooks is not responding right now. Try again shortly.' }); }
  if (!response.ok) return res.status(502).json({ message: 'Could not search Wikibooks right now.' });
  const data = await response.json();
  const pages = data.query?.pages || [];
  res.json({ results: pages.map((page) => ({
    id: page.pageid, title: page.title, url: page.fullurl,
    excerpt: String(page.extract || '').replace(/\s+/g, ' ').slice(0, 420), source: 'Wikibooks',
  })) });
});

export const listResources = asyncHandler(async (req, res) => {
  const subject = await Subject.findOne({ _id: req.params.subjectId, ...subjectScope(req.user) });
  if (!subject) return res.status(404).json({ message: 'Subject not found.' });
  const resources = await Resource.find({ subject: subject._id }).populate('topic', 'title unit').populate('addedBy', 'name').sort({ createdAt: -1 }).lean();
  res.json({ resources });
});

export const addResource = asyncHandler(async (req, res) => {
  const { title, url, excerpt = '', externalId, topic: topicId = null } = req.body;
  const subject = await Subject.findOne({ _id: req.params.subjectId, ...subjectScope(req.user) });
  if (!subject) return res.status(404).json({ message: 'Subject not found or not assigned to you.' });
  let parsed;
  try { parsed = new URL(url); } catch { return res.status(400).json({ message: 'Choose a valid Wikibooks page.' }); }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'en.wikibooks.org' || !parsed.pathname.startsWith('/wiki/')) {
    return res.status(400).json({ message: 'Only pages from en.wikibooks.org can be saved.' });
  }
  if (topicId) {
    const topic = await Topic.findOne({ _id: topicId, subject: subject._id });
    if (!topic) return res.status(400).json({ message: 'Choose a topic from this subject.' });
  }
  const resource = await Resource.create({ subject: subject._id, topic: topicId, title, url: parsed.toString(), excerpt, externalId, source: 'Wikibooks', addedBy: req.user._id });
  res.status(201).json({ resource });
});

export const deleteResource = asyncHandler(async (req, res) => {
  const resource = await Resource.findById(req.params.id);
  if (!resource) return res.status(404).json({ message: 'Resource not found.' });
  if (req.user.role === 'student' && String(resource.addedBy) !== String(req.user._id)) {
    return res.status(403).json({ message: 'You can remove only resources you added.' });
  }
  const subject = await Subject.findOne({ _id: resource.subject, ...subjectScope(req.user) });
  if (!subject) return res.status(403).json({ message: 'You are not assigned to this subject.' });
  await resource.deleteOne();
  res.json({ message: 'Resource removed from this subject.' });
});
