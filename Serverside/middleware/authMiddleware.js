import jwt from "jsonwebtoken";
import User from "../models/user.js";


export const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
    try {
      token = req.headers.authorization.split(" ")[1];
      console.log("Token received:", token);
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log("Decoded token:", decoded);
      req.user = await User.findById(decoded.id).select("-password");
      console.log("User found:", req.user);
      next();
    } catch (err) {
      console.error("Token verification error:", err.message);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }
  if (!token) {
    console.log("No token provided");
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};
