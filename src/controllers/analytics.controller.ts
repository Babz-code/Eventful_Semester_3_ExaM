import { Request, Response } from "express";
import { Event } from "../models/Event";
import { Ticket } from "../models/Ticket";
import { getOrSet } from "../services/cache";

// All-time numbers across every event the creator owns
export const overview = async (req: Request, res: Response): Promise<void> => {
  const creatorId = req.user!.id;

  const data = await getOrSet(`analytics:${creatorId}:overview`, 60, async () => {
    const eventIds = await Event.find({ creator: creatorId }).distinct("_id");

    const [stats] = await Ticket.aggregate([
      { $match: { event: { $in: eventIds }, status: "paid" } },
      {
        $group: {
          _id: null,
          ticketsBought: { $sum: 1 },
          attendees: { $sum: { $cond: ["$scanned", 1, 0] } },
          revenue: { $sum: "$amount" },
          eventees: { $addToSet: "$user" },
        },
      },
    ]);

    return {
      totalEvents: eventIds.length,
      ticketsBought: stats?.ticketsBought ?? 0,
      attendees: stats?.attendees ?? 0, // QR scanned = actually showed up
      uniqueEventees: stats?.eventees.length ?? 0,
      totalRevenue: stats?.revenue ?? 0,
    };
  });

  res.json(data);
};

// Numbers for one specific event
export const eventAnalytics = async (req: Request, res: Response): Promise<void> => {
  const creatorId = req.user!.id;
  const event = await Event.findOne({ _id: req.params.eventId, creator: creatorId });
  if (!event) {
    res.status(404).json({ message: "Event not found" });
    return;
  }

  const data = await getOrSet(`analytics:${creatorId}:event:${event.id}`, 60, async () => {
    const [stats] = await Ticket.aggregate([
      { $match: { event: event._id, status: "paid" } },
      {
        $group: {
          _id: null,
          ticketsBought: { $sum: 1 },
          qrScanned: { $sum: { $cond: ["$scanned", 1, 0] } },
          revenue: { $sum: "$amount" },
          eventees: { $addToSet: "$user" },
        },
      },
    ]);

    const bought = stats?.ticketsBought ?? 0;
    const scanned = stats?.qrScanned ?? 0;
    return {
      event: { id: event.id, title: event.title, capacity: event.capacity },
      ticketsBought: bought,
      eventeesWhoBought: stats?.eventees.length ?? 0,
      qrScanned: scanned,
      notYetScanned: bought - scanned,
      revenue: stats?.revenue ?? 0,
      remainingCapacity: event.capacity - event.ticketsSold,
    };
  });

  res.json(data);
};