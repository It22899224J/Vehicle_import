export type VehicleType = "Petrol" | "Hybrid" | "Electric";

export type Breakdown = {
  cifJPY: number;
  cifLKR: number;
  cid: number;
  cess: number;
  xid: number;
  vel: number;
  sscl: number;
  totalDuty: number;
  vat: number;
  lcFee: number;
  adminClearing: number;
  registration: number;
  totalLanded: number;
};

export type Result = {
  exchangeRate: number;
  freight: number;
  insurance: number;
  portCharges: number;
  lcCharges: number;
  surchargeRate: number;
  surchargeAmount: number;
  dutyRate: number;
  cif: number;
  customsDuty: number;
  vatRate: number;
  vat: number;
  total: number;
};

export function calculateImportCosts(
  priceYen: number,
  engineCC: number,
  vehicleType: "Car" | "Van" | "SUV" | "Hybrid" | "Electric" | "Motorcycle",
  exchangeRateJPYToLKR = 2.15,
  freightLKR = 150000,
  insuranceLKR = 50000,
  portChargesLKR = 25000,
  surchargeRate = 0.1 // 10%
): Result {
  // Determine duty and VAT rates based on vehicle type and engine size
  let dutyRate = 0.35;
  let vatRate = 0.15;

  if (vehicleType === "Electric") {
    dutyRate = 0.1;
    vatRate = 0.05;
  } else if (vehicleType === "Hybrid") {
    // Hybrid gets reduced duty (assumed reduced regardless of CC per policy summary)
    dutyRate = 0.25;
    vatRate = 0.15;
  } else if (vehicleType === "Motorcycle") {
    // Motorcycle flat rate (spec lists <=250cc, we apply flat 25%)
    dutyRate = 0.25;
    vatRate = 0.15;
  } else {
    // Car/Van/SUV rules by engine CC
    if (engineCC > 1500) dutyRate = 0.45;
    else if (engineCC > 1000) dutyRate = 0.4;
    else dutyRate = 0.35;
    vatRate = 0.15;
  }

  // CIF calculation
  const cif = priceYen / exchangeRateJPYToLKR + freightLKR + insuranceLKR;

  const customsDuty = cif * dutyRate;

  // surcharge applies on Duty for non-electric vehicles
  const surchargeAmount =
    vehicleType === "Electric" ? 0 : customsDuty * surchargeRate;

  // LC charges = 1.5% of CIF (per simulation note)
  const lcCharges = cif * 0.015;

  // VAT is applied on (CIF + CustomsDuty + Surcharge)
  const vat = (cif + customsDuty + surchargeAmount) * vatRate;

  const total =
    cif + customsDuty + surchargeAmount + vat + portChargesLKR + lcCharges;

  return {
    exchangeRate: exchangeRateJPYToLKR,
    freight: freightLKR,
    insurance: insuranceLKR,
    portCharges: portChargesLKR,
    lcCharges,
    surchargeRate: vehicleType === "Electric" ? 0 : surchargeRate,
    surchargeAmount,
    dutyRate,
    cif,
    customsDuty,
    vatRate,
    vat,
    total,
  };
}

export function calculateLandedCost(params: {
  vehicleType: VehicleType;
  engineCC: number;
  auctionJPY: number;
  handlingJPY: number;
  exchangeRateLKRperJPY?: number;
  lcPercent?: number; // percent, e.g., 1.5
  adminClearing?: number; // fixed LKR
  registration?: number; // fixed LKR
}): Breakdown {
  const {
    vehicleType,
    engineCC,
    auctionJPY,
    handlingJPY,
    exchangeRateLKRperJPY = 2.09,
    lcPercent = 1.5,
    adminClearing = 425000,
    registration = 49000,
  } = params;

  const cifJPY = auctionJPY + handlingJPY;
  const cifLKR = cifJPY * exchangeRateLKRperJPY;

  // Duty components (focus on Hybrid detailed breakdown)
  let cid = 0;
  let cess = 0;
  let xid = 0;
  let vel = 0;
  let sscl = 0;

  if (vehicleType === "Hybrid") {
    cid = cifLKR * 0.4;
    cess = cifLKR * 0.2;
    xid = cifLKR * 0.85;
    vel = 15000;
    sscl = cifLKR * 0.025;
  } else if (vehicleType === "Petrol") {
    // reasonable defaults for petrol vehicles
    cid = cifLKR * 0.45;
    cess = cifLKR * 0.0;
    xid = cifLKR * 0.0;
    vel = 15000;
    sscl = cifLKR * 0.025;
  } else if (vehicleType === "Electric") {
    cid = cifLKR * 0.1;
    cess = 0;
    xid = 0;
    vel = 0;
    sscl = 0; // assume no SSCL for EVs per policy encouragement
  }

  const totalDuty = cid + cess + xid + vel + sscl;

  // VAT base — assume applied on (CIF + total duties)
  const vatRate = vehicleType === "Electric" ? 0.05 : 0.15;
  const vat = (cifLKR + totalDuty) * vatRate;

  const lcFee = (lcPercent / 100) * cifLKR;

  const totalLanded =
    cifLKR + totalDuty + vat + lcFee + adminClearing + registration;

  return {
    cifJPY,
    cifLKR,
    cid,
    cess,
    xid,
    vel,
    sscl,
    totalDuty,
    vat,
    lcFee,
    adminClearing,
    registration,
    totalLanded,
  };
}
