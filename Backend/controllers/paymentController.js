import mongoose from "mongoose";
import Payment from "../models/paymentModel.js";
import { getInstitutionById } from "../models/institutionModel.js";
import { getStripeClient } from "../services/stripeClient.js";

const frontendUrl = () => (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

function stripePaymentIntentId(session) {
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent?.id;
}

function matchesPayment(session, payment) {
  return (
    session.metadata?.paymentId === payment._id.toString() &&
    session.metadata?.userId === payment.userId.toString() &&
    session.amount_total === payment.amountPaise &&
    session.currency === payment.currency
  );
}

export async function createFeeCheckout(req, res) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ error: "Payments are not configured yet." });
  }

  const institution = await getInstitutionById(req.params.id);
  if (!institution) return res.status(404).json({ error: "Institution not found." });

  const fee = institution.fees?.find(({ _id }) => _id?.toString() === req.params.feeId);
  if (!fee) return res.status(404).json({ error: "Fee record not found." });

  const currency = String(fee.currency || "INR").toLowerCase();
  if (currency !== "inr") {
    return res.status(400).json({ error: "Stripe checkout currently supports INR fee records only." });
  }

  const amountRupees = Number(fee.tuition || 0) + Number(fee.otherCharges || 0);
  const amountPaise = Math.round(amountRupees * 100);
  if (!Number.isSafeInteger(amountPaise) || amountPaise < 1) {
    return res.status(400).json({ error: "This fee record does not have a valid amount to pay." });
  }

  let payment;
  try {
    payment = await Payment.create({
      institutionId: institution._id,
      feeId: fee._id,
      userId: req.authUser._id,
      amountPaise,
      currency,
    });

    const stripe = getStripeClient();
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        customer_email: req.authUser.email,
        line_items: [
          {
            price_data: {
              currency,
              unit_amount: amountPaise,
              product_data: {
                name: `${institution.name} - ${fee.program || "Institution fees"}`,
                description: [fee.academicYear, fee.frequency].filter(Boolean).join(" · "),
              },
            },
            quantity: 1,
          },
        ],
        metadata: {
          paymentId: payment._id.toString(),
          institutionId: institution._id.toString(),
          feeId: fee._id.toString(),
          userId: req.authUser._id.toString(),
        },
        success_url: `${frontendUrl()}/institutions/${institution._id}?payment=success&session_id={CHECKOUT_SESSION_ID}#fees`,
        cancel_url: `${frontendUrl()}/institutions/${institution._id}?payment=cancelled#fees`,
      },
      { idempotencyKey: payment._id.toString() },
    );

    payment.stripeSessionId = session.id;
    await payment.save();
    return res.status(201).json({ checkoutUrl: session.url });
  } catch (error) {
    if (payment) await Payment.deleteOne({ _id: payment._id });
    if (error.message === "Stripe payments are not configured.") {
      return res.status(503).json({ error: "Payments are not configured yet." });
    }
    console.error("Stripe checkout creation failed:", error.message);
    return res.status(502).json({ error: "Unable to start checkout. Please try again." });
  }
}

export async function getCheckoutStatus(req, res) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ error: "Payments are not configured yet." });
  }

  try {
    const payment = await Payment.findOne({
      stripeSessionId: req.params.sessionId,
      userId: req.authUser._id,
    });
    if (!payment) return res.status(404).json({ error: "Payment not found." });

    const session = await getStripeClient().checkout.sessions.retrieve(payment.stripeSessionId);
    if (!matchesPayment(session, payment)) {
      return res.status(400).json({ error: "Checkout details did not match this payment." });
    }

    if (session.payment_status === "paid" && payment.status !== "paid") {
      payment.status = "paid";
      payment.paidAt = new Date();
      payment.stripePaymentIntentId = stripePaymentIntentId(session);
      await payment.save();
    }

    return res.json({ status: payment.status, amountPaise: payment.amountPaise, currency: payment.currency });
  } catch (error) {
    if (error instanceof mongoose.Error) {
      return res.status(400).json({ error: "Invalid payment session." });
    }
    console.error("Stripe payment status lookup failed:", error.message);
    return res.status(502).json({ error: "Unable to check payment status right now." });
  }
}

export async function stripeWebhook(req, res) {
  const signingSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signingSecret) return res.status(503).send("Webhook is not configured.");

  let event;
  try {
    const signature = req.get("stripe-signature");
    event = getStripeClient().webhooks.constructEvent(req.body, signature, signingSecret);
  } catch (error) {
    return res.status(400).send(`Webhook signature verification failed: ${error.message}`);
  }

  const session = event.data.object;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const payment = await Payment.findById(session.metadata?.paymentId);
    if (payment && matchesPayment(session, payment) && session.payment_status === "paid") {
      payment.stripeSessionId = session.id;
      payment.stripePaymentIntentId = stripePaymentIntentId(session);
      payment.status = "paid";
      payment.paidAt = new Date();
      await payment.save();
    }
  } else if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
    await Payment.updateOne(
      { stripeSessionId: session.id, status: "pending" },
      { $set: { status: event.type === "checkout.session.expired" ? "expired" : "failed" } },
    );
  }

  return res.json({ received: true });
}