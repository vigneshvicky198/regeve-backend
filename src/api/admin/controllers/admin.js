import { sendOtpAdmin } from "../../../utils/sendOtpAdmin.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default {
  async create(ctx) {
    try {
      const {
        Name,
        Company_Name,
        Email,
        Phone_Number,
        Occupation,
        Gender,
        DOB,
        ID_Card,
        Password,
      } = ctx.request.body.data;

      const existing = await strapi.db.query("api::admin.admin").findOne({
        where: { Email },
      });

      if (!existing) {
        return ctx.badRequest("Email not verified,Please Request Otp");
      }

      if (!existing.Email_Verify) {
        return ctx.badRequest(
          "Email not verified. Please verify OTP before registering."
        );
      }

      if (existing.Approved_Admin === true) {
        return ctx.badRequest("Account Already Created");
      }

      const hashpassword = await bcrypt.hash(Password, 10);

      const createAdmin = await strapi.entityService.update(
        "api::admin.admin",
        existing.id,
        {
          data: {
            Name,
            Company_Name,
            Phone_Number,
            Occupation,
            Gender,
            DOB,
            ID_Card,
            Password: hashpassword,
            Approved_Admin: false,
          },
        }
      );
      return ctx.send({
        message: "Admin Created Successfully",
        createAdmin,
      });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(
        err.message || "Error While creating Admin"
      );
    }
  },
  async requestOtp(ctx) {
    try {
      const { Email, Name } = ctx.request.body;

      if (!Email) {
        return ctx.badRequest("Email is required");
      }

      const existing = await strapi.db.query("api::admin.admin").findOne({
        where: { Email },
      });

      if (existing && existing.Email_Otp_Expiry) {
        const currentTime = new Date();
        const expiryTime = new Date(existing.Email_Otp_Expiry);

        if (currentTime < expiryTime) {
          const remainingMs = expiryTime.getTime() - currentTime.getTime();

          const remainingMinutes = Math.floor(remainingMs / 60000);
          const remainingSeconds = Math.floor((remainingMs % 60000) / 1000);

          return ctx.badRequest(
            `OTP already sent. Wait ${remainingMinutes} minute(s) and ${remainingSeconds} second(s)`
          );
        }
      }
      const generateOTP = Math.floor(
        100000 + Math.random() * 900000
      ).toString();

      const message = `
    <div style="font-family: Arial, sans-serif; padding: 20px; background: #f7f7f7;">
    <div style="max-width: 500px; margin: auto; background: #ffffff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
      
      <h2 style="color: #333; text-align: center; margin-bottom: 20px;">
        Verification Code
      </h2>

      <p style="font-size: 15px; color: #555;">
        Hello <strong>${Name}</strong>,
      </p>

      <p style="font-size: 15px; color: #555;">
        Thank you for using our platform. Please use the verification code below to complete your email verification process.
      </p>

      <div style="text-align: center; margin: 30px 0;">
        <div style="display: inline-block; background: #4CAF50; color: white; padding: 15px 30px; font-size: 28px; letter-spacing: 4px; border-radius: 6px; font-weight: bold;">
          ${generateOTP}
        </div>
      </div>

      <p style="font-size: 14px; color: #777;">
        This code will expire in <strong>5 minutes</strong>.  
        If you did not request this, please ignore this email.
      </p>

      <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />

      <p style="font-size: 12px; color: #999; text-align: center;">
        © ${new Date().getFullYear()} Regeve Event Management. All rights reserved.
      </p>
    </div>
  </div>
`;
      await sendOtpAdmin(Email, "Your  Verification Otp", message);

      const expiry = new Date(Date.now() + 5 * 60 * 1000);

      if (existing) {
        // Update OTP for existing user
        await strapi.entityService.update("api::admin.admin", existing.id, {
          data: {
            Email_Otp: generateOTP.toString(),
            Email_Otp_Expiry: expiry,
          },
        });
      } else {
        // Create new user with OTP
        await strapi.entityService.create("api::admin.admin", {
          data: {
            Email,
            Name,
            Email_Otp: generateOTP.toString(),
            Email_Otp_Expiry: expiry,
          },
        });
      }

      return ctx.send({
        message: "Admin Email Verification OTP sent!",
      });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(err.message || "Error While sending OTP");
    }
  },
  async verifyOtp(ctx) {
    try {
      const { Email, Email_Otp } = ctx.request.body;

      if (!Email || !Email_Otp) {
        return ctx.badRequest("Email and OTP are required");
      }

      const otpRecord = await strapi.db.query("api::admin.admin").findOne({
        where: { Email },
      });
      if (!otpRecord) {
        return ctx.badRequest("Email not found. Request a new OTP.");
      }

      if (otpRecord.Email_Otp !== Email_Otp) {
        return ctx.badRequest("Invalid Otp");
      }

      const currentDate = new Date(Date.now());

      if (currentDate > new Date(otpRecord.Email_Otp_Expiry)) {
        return ctx.badRequest("Otp expired, Request New ne");
      }

      const verifyEmail = await strapi.entityService.update(
        "api::admin.admin",
        otpRecord.id,
        {
          data: {
            Email_Verify: true,
            Email_Otp: null,
            Email_Otp_Expiry: null,
          },
        }
      );

      ctx.send({
        message: "OTP verified Successfully",
      });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(
        err.message || "Email Verification is Failed"
      );
    }
  },
  async login(ctx) {
    try {
      const { Email, Password } = ctx.request.body;

      if (!Email || !Password) {
        return ctx.badRequest("Email,Password are Required");
      }

      const user = await strapi.db.query("api::admin.admin").findOne({
        where: { Email },
      });

      if (!user) {
        return ctx.badRequest("Invalid Email or Password");
      }

      if (user.Approved_Admin === false) {
        return ctx.badRequest("Please Contact Management For Verification");
      }

      if (!user.Email_Verify) {
        return ctx.badRequest("Email not verified , Please verify Otp ");
      }

      if (user.isLoginned === true) {
        return ctx.badRequest("Already Loginned");
      }

      const passwordMatch = await bcrypt.compare(Password, user.Password);

      if (!passwordMatch) {
        return ctx.badRequest("Invalid Password");
      }

      const token = jwt.sign(
        {
          id: user.id,
          Email: user.Email,
        },
        process.env.JWT_SECRET,
        { expiresIn: "2d" }
      );
      const firstLoginDate = user.Login_Date ? user.Login_Date : new Date();
      const login = await strapi.entityService.update(
        "api::admin.admin",
        user.id,
        {
          data: {
            Login_Date: firstLoginDate,
            Last_Login_Date: new Date(),
            isLoginned: true,
            token: token,
          },
        }
      );

      return ctx.send({
        message: "Login SuccessFull",
        login,
      });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(err.message || "Login is Failed");
    }
  },
  async logout(ctx) {
    try {
      const authHeader = ctx.request.header.authorization;

      if (!authHeader) {
        return ctx.badRequest("Header is missing");
      }

      const token = authHeader.split(" ")[1];
      if (!token) {
        return ctx.badRequest("no token provided");
      }

      let userId;

      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // @ts-ignore
        userId = decoded.id;
      } catch (err) {
        return ctx.unauthorized("Invalid or expired token");
      }

      const user = await strapi.db.query("api::admin.admin").findOne({
        where: { id: userId },
      });
      if (!user) {
        return ctx.badRequest("No register record found for this user");
      }
      if (user.token !== token) {
        return ctx.unauthorized("Session expired. Please login again.");
      }
      const logout = await strapi.entityService.update(
        "api::admin.admin",
        userId,
        {
          data: {
            isLoginned: false,
            token: null,
            Last_Logout_Date: new Date(),
          },
        }
      );
      return ctx.send({ message: "Logout successful", logout });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(err.message || "Logout is Failed");
    }
  },
};
