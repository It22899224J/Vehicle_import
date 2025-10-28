"use client";
import React, { useState, useEffect } from "react";
import { calculateLandedCost, Breakdown, VehicleType } from "../../lib/calc";
import { processImageForOCR, parseOCRText } from "../../lib/ocr";

export default function VehicleImportCalculator() {
  const [model, setModel] = useState<string>("");
  const [year, setYear] = useState<string>("");
  const [engineCC, setEngineCC] = useState<string>("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("Hybrid");
  const [priceYen, setPriceYen] = useState<string>("");
  const [handlingYen, setHandlingYen] = useState<string>("0");
  const [lcPercent, setLcPercent] = useState<string>("1.5");
  const [adminClearing, setAdminClearing] = useState<string>("425000");
  const [exchangeRate, setExchangeRate] = useState<string>("2.09");
  const [result, setResult] = useState<Breakdown | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocrText, setOcrText] = useState<string>("");
  const [isOcrLoading, setIsOcrLoading] = useState<boolean>(false);

  // Auto-parse OCR text when it changes
  useEffect(() => {
    if (ocrText.trim()) {
      const parsed = parseOCRText(ocrText);
      setModel(parsed.model);
      setYear(parsed.year);
      setEngineCC(parsed.engineCC);
      setVehicleType(parsed.vehicleType);
      setPriceYen(parsed.priceYen);
    }
  }, [ocrText]);

  const currency = (value: number) =>
    new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      maximumFractionDigits: 0,
    }).format(value);

  const handleOcr = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsOcrLoading(true);
    setError(null);

    try {
      const text = await processImageForOCR(file);
      setOcrText(text);
    } catch (err) {
      setError("OCR failed. Please try again.");
    } finally {
      setIsOcrLoading(false);
    }
  };

  const parseOcrText = () => {
    // Auto-parsing is now handled by useEffect
    // This function is kept for potential manual parsing if needed
  };

  const handleCalculate = () => {
    setError(null);

    const ccNum = Number(engineCC);
    const auctionJPY = Number(priceYen);
    const handlingJPY = Number(handlingYen || 0);
    const yen = auctionJPY;

    if (!yen || yen <= 0) {
      setError("Please enter a valid Price in Yen");
      return;
    }
    if (!ccNum || ccNum <= 0) {
      setError("Please enter a valid Engine Capacity (cc)");
      return;
    }

    const res = calculateLandedCost({
      vehicleType,
      engineCC: ccNum,
      auctionJPY: auctionJPY,
      handlingJPY: handlingJPY,
      exchangeRateLKRperJPY: Number(exchangeRate),
      lcPercent: Number(lcPercent),
      adminClearing: Number(adminClearing),
      registration: 49000,
    });
    setResult(res);
  };

  const handleReset = () => {
    setModel("");
    setYear("");
    setEngineCC("");
    setPriceYen("");
    setHandlingYen("0");
    setLcPercent("1.5");
    setAdminClearing("425000");
    setExchangeRate("2.09");
    setResult(null);
    setError(null);
    setOcrText("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-blue-900 to-slate-900 p-6 flex items-center justify-center">
      <div className="max-w-4xl w-full bg-white/5 backdrop-blur-xl p-10 rounded-3xl shadow-2xl border border-white/20">
        <h2 className="text-4xl font-extrabold mb-6 text-center text-white tracking-tight drop-shadow-lg">
          <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
            Vehicle Import Calculator
          </span>
          <span className="block text-lg font-medium text-gray-300 mt-2">
            Sri Lanka
          </span>
        </h2>
        <p className="text-base text-gray-300 mb-8 text-center">
          All calculations run in your browser. Upload an auction image for
          instant OCR extraction and auto-fill.
        </p>

        {/* OCR Section */}
        <div className="mb-8 p-6 bg-gradient-to-r from-blue-900/30 via-indigo-900/30 to-purple-900/30 rounded-2xl border border-blue-400/20 shadow-xl">
          <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
            <span className="inline-block w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white mr-2">
              📷
            </span>
            OCR Image Upload & Auto-Fill
          </h3>
          <div className="space-y-4">
            <input
              type="file"
              accept="image/*"
              onChange={handleOcr}
              className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-600 file:text-black hover:file:bg-blue-700 focus:ring-2 focus:ring-blue-500 transition"
            />
            {isOcrLoading && (
              <div className="flex items-center gap-2 text-blue-400 animate-pulse">
                <svg
                  className="animate-spin h-5 w-5 text-blue-400"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8z"
                  />
                </svg>
                Preprocessing image and running OCR...
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Form Fields */}
          <div className="space-y-6">
            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Vehicle Model
              </span>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                placeholder="e.g. Toyota Corolla"
                type="text"
              />
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Year
              </span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
              >
                {Array.from({ length: 16 }, (_, i) => 2010 + i).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Engine Capacity (cc)
              </span>
              <input
                value={engineCC}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setEngineCC(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                placeholder="e.g. 1500"
                type="number"
                min={1}
                list="cc-options"
              />
            </label>
            <datalist id="cc-options">
              <option value="1000" />
              <option value="1200" />
              <option value="1300" />
              <option value="1500" />
              <option value="1600" />
              <option value="1800" />
              <option value="2000" />
              <option value="2200" />
              <option value="2500" />
              <option value="3000" />
            </datalist>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Vehicle Type
              </span>
              <select
                value={vehicleType}
                onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
                  setVehicleType(e.target.value as VehicleType)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
              >
                <option value="Petrol">Petrol</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Electric">Electric</option>
              </select>
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Auction Price (JPY)
              </span>
              <input
                value={priceYen}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setPriceYen(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                placeholder="e.g. 1500000"
                type="number"
                min={0}
              />
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Handling (JPY)
              </span>
              <input
                value={handlingYen}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setHandlingYen(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                placeholder="e.g. 5000"
                type="number"
                min={0}
              />
            </label>
          </div>

          <div className="space-y-6">
            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Exchange Rate (LKR/JPY)
              </span>
              <input
                value={exchangeRate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setExchangeRate(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                type="number"
                step="0.01"
                min={0}
              />
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                LC %
              </span>
              <input
                value={lcPercent}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setLcPercent(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                type="number"
                step="0.1"
                min={0}
              />
            </label>

            <label className="block">
              <span className="text-base text-gray-200 mb-2 block font-medium">
                Admin + Clearing (LKR)
              </span>
              <input
                value={adminClearing}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setAdminClearing(e.target.value)
                }
                className="w-full px-4 py-3 rounded-xl bg-white border border-blue-400/30 text-black placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
                type="number"
                min={0}
              />
            </label>

            <div className="flex gap-4 mt-8">
              <button
                onClick={handleCalculate}
                className="flex-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <span className="mr-2">🧮</span> Calculate
              </button>

              <button
                onClick={handleReset}
                className="flex-1 bg-gradient-to-r from-gray-600 to-gray-700 hover:from-gray-700 hover:to-gray-800 text-white px-6 py-3 rounded-xl font-bold shadow-lg transition transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                <span className="mr-2">🔄</span> Reset
              </button>
            </div>
          </div>
        </div>

        {result && (
          <div className="mt-10 bg-gradient-to-r from-blue-900/30 via-indigo-900/30 to-purple-900/30 backdrop-blur-md p-8 rounded-2xl border border-blue-400/20 shadow-2xl">
            <h3 className="text-3xl font-bold mb-6 text-center text-white drop-shadow-lg">
              Estimated Cost Breakdown
            </h3>
            <p className="text-base text-gray-300 mb-8 text-center">
              <span className="font-semibold text-white">
                {model || "(Model)"}
              </span>{" "}
              — {year || "(Year)"} — {engineCC || "(CC)"} cc
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-gradient-to-r from-blue-500/30 to-blue-600/30 p-5 rounded-xl border border-blue-500/30 shadow-md">
                <div className="text-blue-300 text-sm font-medium">
                  CIF (JPY)
                </div>
                <div className="text-white text-xl font-bold">
                  {result.cifJPY.toLocaleString()} JPY
                </div>
              </div>

              <div className="bg-gradient-to-r from-green-500/30 to-green-600/30 p-5 rounded-xl border border-green-500/30 shadow-md">
                <div className="text-green-300 text-sm font-medium">
                  CIF (LKR)
                </div>
                <div className="text-white text-xl font-bold">
                  {currency(result.cifLKR)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-purple-500/30 to-purple-600/30 p-5 rounded-xl border border-purple-500/30 shadow-md">
                <div className="text-purple-300 text-sm font-medium">
                  Total Duty
                </div>
                <div className="text-white text-xl font-bold">
                  {currency(result.totalDuty)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-yellow-500/30 to-yellow-600/30 p-5 rounded-xl border border-yellow-500/30 shadow-md">
                <div className="text-yellow-300 text-sm font-medium">VAT</div>
                <div className="text-white text-xl font-bold">
                  {currency(result.vat)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-red-500/30 to-red-600/30 p-5 rounded-xl border border-red-500/30 shadow-md">
                <div className="text-red-300 text-sm font-medium">
                  LC Fee ({Number(lcPercent)}%)
                </div>
                <div className="text-white text-xl font-bold">
                  {currency(result.lcFee)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-indigo-500/30 to-indigo-600/30 p-5 rounded-xl border border-indigo-500/30 shadow-md">
                <div className="text-indigo-300 text-sm font-medium">
                  Admin + Clearing
                </div>
                <div className="text-white text-xl font-bold">
                  {currency(result.adminClearing)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-pink-500/30 to-pink-600/30 p-5 rounded-xl border border-pink-500/30 shadow-md">
                <div className="text-pink-300 text-sm font-medium">
                  Registration
                </div>
                <div className="text-white text-xl font-bold">
                  {currency(result.registration)}
                </div>
              </div>

              <div className="bg-gradient-to-r from-emerald-500/30 to-emerald-600/30 p-5 rounded-xl border border-emerald-500/30 shadow-md md:col-span-2 lg:col-span-1">
                <div className="text-emerald-300 text-sm font-medium">
                  Total Landed Cost
                </div>
                <div className="text-white text-2xl font-extrabold">
                  {currency(result.totalLanded)}
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-blue-400/20">
              <h4 className="text-xl font-semibold mb-4 text-white">
                Detailed Duty Breakdown
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-base">
                <div className="bg-white/10 p-4 rounded-xl shadow">
                  <div className="text-gray-300">CID (40%)</div>
                  <div className="text-white font-semibold">
                    {currency(result.cid)}
                  </div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl shadow">
                  <div className="text-gray-300">CESS (20%)</div>
                  <div className="text-white font-semibold">
                    {currency(result.cess)}
                  </div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl shadow">
                  <div className="text-gray-300">XID (85%)</div>
                  <div className="text-white font-semibold">
                    {currency(result.xid)}
                  </div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl shadow">
                  <div className="text-gray-300">VEL (fixed)</div>
                  <div className="text-white font-semibold">
                    {currency(result.vel)}
                  </div>
                </div>
                <div className="bg-white/10 p-4 rounded-xl shadow md:col-span-2">
                  <div className="text-gray-300">SSCL (2.5%)</div>
                  <div className="text-white font-semibold">
                    {currency(result.sscl)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
