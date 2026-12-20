import axios from "axios";

const client = () =>
  axios.create({
    baseURL: "https://api.paystack.co",
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
  });

export const initializeTransaction = async (params: {
  email: string;
  amountKobo: number;
  reference: string;
  metadata?: Record<string, unknown>;
}) => {
  const res = await client().post("/transaction/initialize", {
    email: params.email,
    amount: params.amountKobo,
    reference: params.reference,
    metadata: params.metadata,
  });
  return res.data.data as { authorization_url: string; access_code: string; reference: string };
};

export const verifyTransaction = async (reference: string) => {
  const res = await client().get(`/transaction/verify/${reference}`);
  return res.data.data as { status: string; amount: number; reference: string };
};