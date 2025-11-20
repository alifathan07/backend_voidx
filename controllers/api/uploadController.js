import { prisma } from "../../db.js";

export const uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Create the image URL - this will be relative to your backend server
    const imageUrl = `/uploads/${req.file.filename}`;

    // If a sectionId is provided, update that section's image
    if (req.body.sectionId) {
      const sectionId = parseInt(req.body.sectionId);
      const section = await prisma.section.findUnique({
        where: { id: sectionId }
      });

      if (section.type === 'gallery') {
        // For gallery sections, update both the image field and the content.images array
        const currentImages = section.content?.images || [];
        await prisma.section.update({
          where: { id: sectionId },
          data: { 
            image: imageUrl,
            content: {
              ...section.content,
              images: [...currentImages, imageUrl]
            }
          }
        });
      } else {
        // For other sections, just update the image field
        await prisma.section.update({
          where: { id: sectionId },
          data: { image: imageUrl }
        });
      }
      return res.json({ url: imageUrl, message: "Image uploaded and section updated" });
    }

    // Otherwise just return the image URL
    return res.json({ url: imageUrl, message: "Image uploaded successfully" });

  } catch (error) {
    console.error('Upload error:', error);
    return res.status(500).json({ message: "Error uploading image" });
  }
};