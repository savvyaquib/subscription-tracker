import Subscription from "../models/subscription.model.js";

// Create subscription
export const createSubscription = async (req, res, next) => {
  try {
    const subscription = new Subscription({
      ...req.body,
      user: req.user._id,
    });
    await subscription.save();

    // Optionally trigger Upstash workflow if configured
    try {
      const { workflowClient } = await import("../config/upstash.js");
      const { SERVER_URL } = await import("../config/env.js");
      await workflowClient.trigger({
        url: `${SERVER_URL}/api/v1/workflows/subscription/reminder`,
        body: { subscriptionId: subscription.id },
        headers: { "content-type": "application/json" },
        retries: 0,
      });
    } catch (_) {
      // Workflow is optional — silently skip if not configured
    }

    res.status(201).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

// Get all subscriptions for a user
export const getUserSubscriptions = async (req, res, next) => {
  try {
    if (req.user._id.toString() !== req.params.id) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }
    const subscriptions = await Subscription.find({ user: req.params.id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: subscriptions });
  } catch (error) {
    next(error);
  }
};

// Get single subscription
export const getSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) {
      const error = new Error("Subscription not found");
      error.statusCode = 404;
      throw error;
    }
    if (subscription.user.toString() !== req.user._id.toString()) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }
    res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

// Update subscription
export const updateSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) {
      const error = new Error("Subscription not found");
      error.statusCode = 404;
      throw error;
    }
    if (subscription.user.toString() !== req.user._id.toString()) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }

    const allowed = ["name", "price", "currency", "frequency", "category", "paymentMethod"];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) subscription[field] = req.body[field];
    });
    await subscription.save();

    res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

// Cancel subscription
export const cancelSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) {
      const error = new Error("Subscription not found");
      error.statusCode = 404;
      throw error;
    }
    if (subscription.user.toString() !== req.user._id.toString()) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }
    subscription.status = "cancelled";
    await subscription.save();
    res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

// Delete subscription
export const deleteSubscription = async (req, res, next) => {
  try {
    const subscription = await Subscription.findById(req.params.id);
    if (!subscription) {
      const error = new Error("Subscription not found");
      error.statusCode = 404;
      throw error;
    }
    if (subscription.user.toString() !== req.user._id.toString()) {
      const error = new Error("Unauthorized");
      error.statusCode = 401;
      throw error;
    }
    await Subscription.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: "Subscription deleted" });
  } catch (error) {
    next(error);
  }
};
