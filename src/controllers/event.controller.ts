import { Request, Response } from "express";
import { Event } from "../models/Event";
import { getOrSet, invalidate } from "../services/cache";

export const createEvent = async (req: Request, res: Response): Promise<void> => {
  const { title, description, venue, category, date, price, capacity, reminderOffsets } = req.body;

  if (!title || !description || !venue || !date || price === undefined || !capacity) {
    res.status(400).json({ message: "title, description, venue, date, price and capacity are required" });
    return;
  }
  if (new Date(date).getTime() <= Date.now()) {
    res.status(400).json({ message: "Event date must be in the future" });
    return;
  }

  const event = await Event.create({
    title, description, venue, category, date, price, capacity,
    reminderOffsets: reminderOffsets ?? [24],
    creator: req.user!.id,
  });
  await invalidate("events:list:*");
  res.status(201).json({ event });
};

// Eventees browse upcoming events
export const listEvents = async (req: Request, res: Response): Promise<void> => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 10, 50);
  const category = req.query.category ? String(req.query.category) : undefined;

  const key = `events:list:${page}:${limit}:${category ?? "all"}`;
  const events = await getOrSet(key, 60, async () => {
    const filter: Record<string, unknown> = { date: { $gt: new Date() } };
    if (category) filter.category = category;
    return Event.find(filter)
      .sort({ date: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("creator", "name");
  });

  res.json({ page, count: events.length, events });
};

// Creators see only their own events
export const myEvents = async (req: Request, res: Response): Promise<void> => {
  const events = await Event.find({ creator: req.user!.id }).sort({ date: 1 });
  res.json({ count: events.length, events });
};

export const getEvent = async (req: Request, res: Response): Promise<void> => {
  const id = String(req.params.id);
  const event = await getOrSet(`event:${id}`, 120, () =>
    Event.findById(id).populate("creator", "name")
  );
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  res.json({ event });
};

// Share links for social media
export const shareEvent = async (req: Request, res: Response): Promise<void> => {
  const event = await Event.findById(req.params.id);
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }
  const url = encodeURIComponent(`${process.env.BASE_URL}/api/events/${event.id}`);
  const text = encodeURIComponent(`Join me at ${event.title} on ${event.date.toDateString()}!`);

  res.json({
    shareUrl: decodeURIComponent(url),
    links: {
      twitter: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      whatsapp: `https://wa.me/?text=${text}%20${url}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      telegram: `https://t.me/share/url?url=${url}&text=${text}`,
    },
  });
};