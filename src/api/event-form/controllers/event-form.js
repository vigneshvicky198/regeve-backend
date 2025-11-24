import fs from "fs";
import path from "path";
import QRCode from "qrcode";
import nodemailer from "nodemailer";

export default {
  async create(ctx) {
    try {
      const {
        Name,
        Age,
        Gender,
        Company_ID,
        Phone_Number,
        Email,
        WhatsApp_Number,
        Address,
        Children_Count,
        Adult_Count,
        Veg_Count,
        Non_Veg_Count,
        Photo, // file ID from frontend
      } = ctx.request.body.data;

      // 1️⃣ Prevent duplicate user
      const phoneExists = await strapi.db
        .query("api::event-form.event-form")
        .findOne({ where: { Phone_Number } });

      if (phoneExists) return ctx.badRequest("Phone already registered");

      // 2️⃣ Generate Member ID
      const last = await strapi.db
        .query("api::event-form.event-form")
        .findMany({ orderBy: { id: "desc" }, limit: 1 });

      let nextNumber = 1;
      if (last.length > 0 && last[0].Member_ID) {
        nextNumber = parseInt(last[0].Member_ID.replace("B", ""), 10) + 1;
      }

      const Member_ID = `B${String(nextNumber).padStart(3, "0")}`;

      // 3️⃣ FIXED: Correct uploads path for Strapi v5
      const uploadsBase = path.resolve("public/uploads");
      const userFolder = path.join(uploadsBase, Member_ID);

      // Ensure base uploads folder exists
      if (!fs.existsSync(uploadsBase)) {
        fs.mkdirSync(uploadsBase, { recursive: true });
      }  

      // Ensure user's folder exists
      if (!fs.existsSync(userFolder)) {
        fs.mkdirSync(userFolder, { recursive: true });
      }

      // 4️⃣ MOVE USER PHOTO INTO THEIR FOLDER
      let finalPhotoId = Photo;
      let photoUrl = null;

      if (Photo) {
        const fileData = await strapi.entityService.findOne(
          "plugin::upload.file",
          Photo
        );

        const oldPath = path.join(uploadsBase, fileData.hash + fileData.ext);

        const cleanName = Name.replace(/\s+/g, "");
        const newFileName = `${Member_ID}_${cleanName}${fileData.ext}`;

        const newFilePath = path.join(userFolder, newFileName);

        fs.renameSync(oldPath, newFilePath);

        photoUrl = `/uploads/${Member_ID}/${newFileName}`;

        await strapi.entityService.update("plugin::upload.file", Photo, {
          data: {
            name: newFileName,
            url: photoUrl,
            hash: `${Member_ID}_${cleanName}`,
          },
        });

        finalPhotoId = Photo;
      }

      //qr

      const userDetailsLink = `https://www.regeve.in/#/member-details/${Member_ID}`;
      const qrFileName = `${Member_ID}_QR.png`;
      const qrFilePath = path.join(userFolder, qrFileName);

      await QRCode.toFile(qrFilePath, userDetailsLink);

      const qrStat = fs.statSync(qrFilePath);

      const uploadedQR = await strapi.db.query("plugin::upload.file").create({
        data: {
          name: qrFileName,
          hash: qrFileName.replace(".png", ""),
          ext: ".png",
          mime: "image/png",
          size: qrStat.size / 1024,
          url: `/uploads/${Member_ID}/${qrFileName}`,
          provider: "local",
          folderPath: `/uploads/${Member_ID}`,
        },
      });

      const qrFileId = uploadedQR.id;
      // 7️⃣ CREATE ENTRY IN DATABASE
      const entry = await strapi.entityService.create(
        "api::event-form.event-form",
        {
          data: {
            Member_ID,
            Name,
            Age,
            Gender,
            Company_ID,
            Phone_Number,
            Email,
            WhatsApp_Number,
            Address,
            Children_Count,
            Adult_Count,
            Veg_Count,
            Non_Veg_Count,
            Photo: finalPhotoId,
            QRCode: qrFileId, // saved correctly
            IsPresent:false
          },
        }
      );
      const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
        tls: {
          rejectUnauthorized: false,
        },
      });

      const emailHTML = `
  <div style="
    font-family: Arial, sans-serif; 
    color: #333;
    background: #f7f7f7; 
    padding: 30px; 
  ">
    <div style="
      max-width: 600px; 
      margin: auto; 
      background: #ffffff; 
      padding: 25px; 
      border-radius: 10px; 
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    ">

      <h2 style="color: #2c3e50; text-align: center; margin-bottom: 20px;">
        Registration Successful 🎉
      </h2>

      <p style="font-size: 16px; line-height: 1.6;">
        Hello <strong>${Name}</strong>,
      </p>

      <p style="font-size: 16px; line-height: 1.6;">
        Thank you for registering with us. Your details have been successfully saved.
      </p>

      <div style="
        background: #f0f6ff; 
        padding: 15px; 
        border-left: 4px solid #0d6efd; 
        margin: 20px 0;
        border-radius: 6px;
      ">
        <p style="margin: 0; font-size: 16px;">
          <strong>Member ID:</strong> 
          <span style="color: #0d6efd;">${Member_ID}</span>
        </p>
      </div>

      <div style="text-align: center; margin: 30px 0;">
        <a href="https://www.regeve.in/#/member-details/${Member_ID}"
          style="
            background: #0d6efd;
            color: white;
            padding: 12px 22px;
            border-radius: 6px;
            text-decoration: none;
            font-size: 15px;
            font-weight: bold;
            display: inline-block;
          ">
          View Your Details
        </a>
      </div>

      <div style="text-align: center; margin: 20px 0;">
        <img 
          src="https://api.regeve.in/uploads/${Member_ID}/${qrFileName}" 
          alt="QR Code"
          style="width: 180px; border: 1px solid #ddd; padding: 8px; border-radius: 8px;"
        />
      </div>
      <div>
      <a href="https://wa.me/${WhatsApp_Number}?text=Here%20is%20your%20QR%20Code:%20https://api.moviemads.com/uploads/${Member_ID}/${qrFileName}">
      Send QR Code to WhatsApp
       </a>
      </div> 

      <p style="font-size: 15px; line-height: 1.6;">
        If you have any question, feel free to reply to this email.
      </p>

      <p style="font-size: 15px; line-height: 1.6; margin-top: 30px;">
        Regards,<br/>
        <strong>Your Company Name</strong>
      </p>

    </div>
  </div>
`;

      await transporter.sendMail({
        from: process.env.SMTP_USER,
        to: Email,
        subject: "Registration Successful - Your Member ID",
        html: emailHTML,
      });

      return ctx.send({
        message: "Event form created successfully!",
        data: entry,
      });
    } catch (err) {
      console.error("❌ Error:", err);
      return ctx.internalServerError(err.message);
    }
  },
  async find(ctx) {
    try {
      const { Member_ID } = ctx.params;

      if (Member_ID) {
        const getByID = await strapi.db
          .query("api::event-form.event-form")
          .findOne({
            where: { Member_ID },
            populate: true,
          });
        if (!getByID) {
          return ctx.badRequest("Member ID not found");
        }
        return ctx.send({ data: getByID });
      }
      const allEntries = await strapi.db
        .query("api::event-form.event-form")
        .findMany({populate:true });
      return ctx.send({ data: allEntries });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(err.message);
    }
  },
  async delete(ctx) {
    try {
      const { Member_ID } = ctx.params;

      if (Member_ID) {
        const deleteByID = await strapi.db
          .query("api::event-form.event-form")
          .deleteMany({
            where: { Member_ID },
          });
        if (!deleteByID) {
          return ctx.badRequest("Member ID not found");
        }
        return ctx.send({
          message: "Event form deleted successfully",
          data: deleteByID,
        });
      }

      const allDeletes = await strapi.db
        .query("api::event-form.event-form")
        .deleteMany({});
      return ctx.send({
        message: "All event forms deleted successfully",
        data: allDeletes,
      });
    } catch (err) {
      console.error(err.message);
      return ctx.internalServerError(err.message);
    }
  },
  async update(ctx) {
    try {
      const { Member_ID } = ctx.params;
      const updates = ctx.request.body.data;

      if (!Member_ID) return ctx.badRequest("Member ID is required");

      // Fetch existing record
      const existing = await strapi.db
        .query("api::event-form.event-form")
        .findOne({
          where: { Member_ID },
          populate: { Photo: true, QRCode: true },
        });

      if (!existing) return ctx.badRequest("Member not found");

      // Base upload folder
      const uploadsBase = path.resolve("public/uploads");
      const userFolder = path.join(uploadsBase, Member_ID);

      if (!fs.existsSync(userFolder)) {
        fs.mkdirSync(userFolder, { recursive: true });
      }

      // -----------------------------------------------------
      // 1️⃣ UPDATE PHOTO (optional)
      // -----------------------------------------------------
      let updatedPhotoId = existing.Photo?.id || null;

      if (updates.Photo) {
        const fileData = await strapi.entityService.findOne(
          "plugin::upload.file",
          updates.Photo
        );

        const oldPath = path.join(uploadsBase, fileData.hash + fileData.ext);

        const cleanName = (updates.Name || existing.Name).replace(/\s+/g, "");
        const newFileName = `${Member_ID}_${cleanName}${fileData.ext}`;
        const newFilePath = path.join(userFolder, newFileName);

        fs.renameSync(oldPath, newFilePath);

        await strapi.entityService.update(
          "plugin::upload.file",
          updates.Photo,
          {
            data: {
              name: newFileName,
              url: `/uploads/${Member_ID}/${newFileName}`,
              hash: `${Member_ID}_${cleanName}`,
            },
          }
        );

        updatedPhotoId = updates.Photo;
      }

      // -----------------------------------------------------
      // 2️⃣ RE-GENERATE QR CODE
      // -----------------------------------------------------
      const qrFileName = `${Member_ID}_QR.png`;
      const qrFilePath = path.join(userFolder, qrFileName);

      // LOCAL FRONTEND LINK
      const memberLink = `http://localhost:5173/member-details/${Member_ID}`;

      await QRCode.toFile(qrFilePath, memberLink);

      const qrStats = fs.statSync(qrFilePath);

      await strapi.db.query("plugin::upload.file").update({
        where: { id: existing.QRCode?.id },
        data: {
          name: qrFileName,
          hash: qrFileName.replace(".png", ""),
          size: qrStats.size / 1024,
          url: `/uploads/${Member_ID}/${qrFileName}`,
        },
      });

      // -----------------------------------------------------
      // 3️⃣ UPDATE ENTRY
      // -----------------------------------------------------
      const updatedEntry = await strapi.entityService.update(
        "api::event-form.event-form",
        existing.id,
        {
          data: {
            ...updates,
            Photo: updatedPhotoId,
            QRCode: existing.QRCode.id,
            publishedAt: new Date().toISOString(),
          },
        }
      );

      return ctx.send({
        message: "Updated successfully",
        data: updatedEntry,
      });
    } catch (err) {
      console.error("❌ Update Error:", err);
      return ctx.internalServerError(err.message);
    }
  },
};