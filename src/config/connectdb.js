const { connect } = require("mongoose");
const { notifyError } = require("../utils/errorNotifier");

const connectDB = async () => {
    try {
        const uri = process.env.MONGO_URI || process.env.MONGO_URL;
        if (!uri) throw new Error("MONGO_URI environment variable is not set");
        await connect(uri);
        console.log("MongoDB connected");
    } catch (error) {
        // Log and notify via Telegram (if configured)
        notifyError(error, { where: "connectDB" }).catch(() => {});
        console.error("Failed to connect to MongoDB:", error);
        throw error;
    }
};

module.exports = connectDB;