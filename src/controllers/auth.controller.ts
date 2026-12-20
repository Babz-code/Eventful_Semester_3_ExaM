import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/User";

const signToken = (id: string, role: string): string =>
  jwt.sign({ id, role }, process.env.JWT_SECRET as string, {
    expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as jwt.SignOptions["expiresIn"],
  });

export const register = async (req: Request, res: Response): Promise<void> => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password || !role) {
    res.status(400).json({ message: "name, email, password and role are required" });
    return;
  }
  if (!["creator", "eventee"].includes(role)) {
    res.status(400).json({ message: "role must be 'creator' or 'eventee'" });
    return;
  }
  if (await User.findOne({ email: String(email).toLowerCase() })) {
    res.status(409).json({ message: "Email already registered" });
    return;
  }

  const user = await User.create({ name, email, password, role });
  const token = signToken(user.id, user.role);
  res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ message: "email and password are required" });
    return;
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({ message: "Invalid email or password" });
    return;
  }

  const token = signToken(user.id, user.role);
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
};

export const me = async (req: Request, res: Response): Promise<void> => {
  const user = await User.findById(req.user!.id);
  res.json({ user });
};