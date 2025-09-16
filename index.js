const fs = require("fs");

// --- Helper Functions for BigInt Arithmetic ---

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) {
    [a, b] = [b, a % b];
  }
  return a;
}

function lcm(a, b) {
  if (a === 0n || b === 0n) return 1n; // LCM with 0 is tricky, for denominators 1 is safe
  return (a * b) / gcd(a, b);
}

// --- Helper Functions for Polynomials (Arrays of BigInts) ---

function polyAdd(p, q) {
  const len = Math.max(p.length, q.length);
  const res = Array(len).fill(0n);
  for (let i = 0; i < len; i++) {
    if (i < p.length) res[i] += p[i];
    if (i < q.length) res[i] += q[i];
  }
  return res;
}

function polyMultiply(p, q) {
  const res = Array(p.length + q.length - 1).fill(0n);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      res[i + j] += p[i] * q[j];
    }
  }
  return res;
}

function polyScale(p, s) {
  return p.map(c => c * s);
}

// --- Core Lagrange Interpolation Logic (Corrected) ---

function lagrangePolynomial(x, y) {
  const n = x.length;
  const basisPolynomials = [];
  const denominators = [];
  
  // 1. Calculate numerator polynomial and denominator for each basis polynomial Li(x)
  for (let i = 0; i < n; i++) {
    let numerator = [1n];
    let denominator = 1n;
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        numerator = polyMultiply(numerator, [-x[j], 1n]);
        denominator *= (x[i] - x[j]);
      }
    }
    basisPolynomials.push(numerator);
    denominators.push(denominator);
  }

  // 2. Find the least common multiple of all denominators
  const commonDenominator = denominators.reduce((acc, curr) => lcm(acc, curr), 1n);

  // 3. Scale each basis polynomial and sum them up
  let finalNumeratorPoly = [0n];
  for (let i = 0; i < n; i++) {
    const scaleFactor = (commonDenominator * y[i]) / denominators[i];
    const scaledPoly = polyScale(basisPolynomials[i], scaleFactor);
    finalNumeratorPoly = polyAdd(finalNumeratorPoly, scaledPoly);
  }

  // 4. Perform the final division
  const finalCoeffs = finalNumeratorPoly.map(c => c / commonDenominator);
  
  return finalCoeffs;
}

// --- Utility and Main Execution ---

function stringToBigInt(valueStr, base) {
  const bigBase = BigInt(base);
  let result = 0n;
  for (let i = 0; i < valueStr.length; i++) {
    const digit = BigInt(parseInt(valueStr[i], base));
    result = result * bigBase + digit;
  }
  return result;
}

function polyToString(coeffs) {
  const n = coeffs.length - 1;
  if (n < 0) return "0";
  const parts = coeffs.map((coeff, power) => {
    if (coeff === 0n) return null;
    let part = "";
    const absCoeff = coeff < 0n ? -coeff : coeff;
    if (power < n) part += coeff < 0n ? " - " : " + ";
    else if (coeff < 0n) part += "-";
    if (absCoeff !== 1n || power === 0) part += absCoeff.toString();
    if (power > 0) part += "x";
    if (power > 1) part += `^${power}`;
    return { power, part };
  }).filter(Boolean);
  return parts.sort((a, b) => b.power - a.power).map(p => p.part).join("");
}

try {
  const rawData = fs.readFileSync("hashira2.json", "utf8");
  const data = JSON.parse(rawData);
  const x = [], y = [];
  for (const key of Object.keys(data)) {
    if (key !== "keys") {
      x.push(BigInt(key));
      y.push(stringToBigInt(data[key].value, data[key].base));
    }
  }
  
  const coeffs = lagrangePolynomial(x, y);

  console.log("X values:", x.map(String));
  console.log("Y values:", y.map(String));
  console.log("Polynomial coefficients (lowest power first):", coeffs.map(String));
  console.log("Polynomial P(x) =", polyToString(coeffs));
  console.log("Constant term c =", coeffs[0].toString());

} catch (error) {
  console.error("An error occurred:", error.message);
  console.error("Please ensure 'hashira.json' exists and is valid.");
}