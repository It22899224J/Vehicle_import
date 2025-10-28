import { createWorker } from "tesseract.js";
import { VehicleType } from "./calcAdvanced";

export interface ParsedOCRData {
  model: string;
  year: string;
  engineCC: string;
  vehicleType: VehicleType;
  priceYen: string;
}

/**
 * Preprocesses the image and runs OCR to extract text.
 * @param file The uploaded image file
 * @returns Promise<string> The extracted text
 */
export async function processImageForOCR(file: File): Promise<string> {
  // Load image
  const img = new Image();
  img.src = URL.createObjectURL(file);
  await new Promise<void>((resolve) => {
    img.onload = () => resolve();
  });

  // Create canvas for preprocessing
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  // Resize to 800px width for better OCR (maintain aspect ratio)
  const scale = Math.min(800 / img.width, 1); // Don't upscale
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;

  // Draw scaled image
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  ctx.scale(1 / scale, 1 / scale); // Reset scale

  // Apply grayscale filter
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    data[i] = gray; // R
    data[i + 1] = gray; // G
    data[i + 2] = gray; // B
    // Alpha remains unchanged
  }
  ctx.putImageData(imageData, 0, 0);

  // Run OCR on preprocessed image
  const worker = await createWorker("eng");
  const {
    data: { text },
  } = await worker.recognize(canvas);
  await worker.terminate();
  return text;
}

/**
 * Parses OCR text to extract key vehicle info.
 * Focus: Year, Engine CC, Price, Fuel Type
 */
export function parseOCRText(text: string): ParsedOCRData {
  const lowerText = text.toLowerCase();
  console.log("🔍 OCR Text Extracted:", lowerText);

  let model = "";
  let year = "";
  let engineCC = "";
  let vehicleType: VehicleType = "Hybrid";
  let priceYen = "";

  // Split text into lines for structured parsing
  const lines = lowerText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line);

  // Helper function to find value after a label
  const findValueAfterLabel = (label: string): string => {
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(label.toLowerCase())) {
        // Look in the same line or next line
        const line = lines[i];
        const labelIndex = line.indexOf(label.toLowerCase());
        if (labelIndex !== -1) {
          const afterLabel = line.substring(labelIndex + label.length).trim();
          if (afterLabel) return afterLabel;
        }
        // Check next line if exists
        if (i + 1 < lines.length) {
          return lines[i + 1].trim();
        }
      }
    }
    return "";
  };

  // Extract Model
  const modelValue = findValueAfterLabel("model");
  if (modelValue) {
    // Clean up model name
    let fullModel = modelValue.replace(/\d{3,4}\s*c[ck]?/i, "").trim();
    fullModel = fullModel.replace(/model[:\s]*/i, "").trim();
    // Capitalize first letter
    model = fullModel.charAt(0).toUpperCase() + fullModel.slice(1);
    console.log("🚗 Found Model:", model);
  }

  // Extract Registration Year
  const yearValue =
    findValueAfterLabel("registration year") || findValueAfterLabel("year");
  if (yearValue) {
    const yearMatch = yearValue.match(/(\d{4})/);
    if (yearMatch) {
      year = yearMatch[1];
      console.log("📅 Found Year:", year);
    }
  }

  // Extract Engine CC
  // First, try to find number followed by "cc" in the full text
  const ccPattern = /(\d{3,4})[\s.]*cc?/i;
  const ccMatchFull = lowerText.match(ccPattern);
  if (ccMatchFull) {
    const ccNum = parseInt(ccMatchFull[1]);
    // Validate: reasonable CC range (500-3000), exclude years (2000-2030)
    if (ccNum >= 500 && ccNum <= 3000 && !(ccNum >= 2000 && ccNum <= 2030)) {
      engineCC = ccMatchFull[1];
      console.log("⚙️ Found Engine CC:", engineCC);
    }
  }

  // Fallback: use label-based approach
  if (!engineCC) {
    const ccValue =
      findValueAfterLabel("engine cc") || findValueAfterLabel("cc");
    if (ccValue) {
      const ccMatch = ccValue.match(/(\d{3,4})/);
      if (ccMatch) {
        const ccNum = parseInt(ccMatch[1]);
        if (
          ccNum >= 500 &&
          ccNum <= 3000 &&
          !(ccNum >= 2000 && ccNum <= 2030)
        ) {
          engineCC = ccMatch[1];
          console.log("⚙️ Found Engine CC (label):", engineCC);
        }
      }
    }
  }

  // Extract Price (Sold for)
  // First, try to find number followed by ¥ in the full text
  const pricePattern = /(\d{1,3}(?:[,.]\d{3})*(?:\s+\d{3})*)\s*[¥%]/i;
  const priceMatchFull = lowerText.match(pricePattern);
  if (priceMatchFull) {
    const cleanPrice = priceMatchFull[1]
      .replace(/[,.]/g, "")
      .replace(/\s+/g, "");
    const priceNum = parseInt(cleanPrice);
    if (priceNum >= 100000 && priceNum <= 50000000) {
      priceYen = cleanPrice;
      console.log("💰 Found Price:", priceYen);
    }
  }

  // Fallback: use label-based approach
  if (!priceYen) {
    const priceValue =
      findValueAfterLabel("sold for") || findValueAfterLabel("price");
    if (priceValue) {
      const priceMatch = priceValue.match(
        /(\d{1,3}(?:[,.]\d{3})*(?:\s+\d{3})*)/
      );
      if (priceMatch) {
        const cleanPrice = priceMatch[1]
          .replace(/[,.]/g, "")
          .replace(/\s+/g, "");
        const priceNum = parseInt(cleanPrice);
        if (priceNum >= 100000 && priceNum <= 50000000) {
          priceYen = cleanPrice;
          console.log("💰 Found Price (label):", priceYen);
        }
      }
    }
  }

  // Vehicle Type: Detect from text or equipment
  const equipmentValue = findValueAfterLabel("equipment");
  const fullText = lowerText;

  if (
    fullText.includes("hybrid") ||
    fullText.includes("hev") ||
    fullText.includes("e:hev") ||
    equipmentValue.includes("hybrid") ||
    equipmentValue.includes("hev")
  ) {
    console.log("🔋 Set Vehicle Type: Hybrid");
    vehicleType = "Hybrid";
  } else if (
    fullText.includes("electric") ||
    fullText.includes("ev") ||
    fullText.includes("battery") ||
    equipmentValue.includes("electric") ||
    equipmentValue.includes("ev")
  ) {
    console.log("🔌 Set Vehicle Type: Electric");
    vehicleType = "Electric";
  } else {
    console.log("⛽ Set Vehicle Type: Petrol");
    vehicleType = "Petrol";
  }

  return { model, year, engineCC, vehicleType, priceYen };
}

// Test function for OCR parsing
export function testOCRParse() {
  const testText = "1500. hobrid";
  console.log("Testing OCR parse with:", testText);
  const result = parseOCRText(testText);
  console.log("Parsed result:", result);
}
