import { describe, it, expect } from 'vitest';
import {
  formatPKR,
  formatLiters,
  validatePakistaniPhone,
  validateCNIC,
  normalizeCNIC,
  formatCNIC,
  calculateVariancePercent,
  isVarianceExceeded,
  interpolateVolume,
  toDecimal,
} from '@/lib/utils';

describe('Utility Functions', () => {
  describe('formatPKR', () => {
    it('should format number as Pakistani Rupees', () => {
      expect(formatPKR(1000)).toContain('1,000.00');
      expect(formatPKR(289.50)).toContain('289.50');
      expect(formatPKR(1234567.89)).toContain('1,234,567.89');
    });

    it('should handle string input', () => {
      expect(formatPKR('1000')).toContain('1,000.00');
      expect(formatPKR('289.50')).toContain('289.50');
    });

    it('should handle zero', () => {
      expect(formatPKR(0)).toContain('0.00');
    });

    it('should handle negative numbers', () => {
      const result = formatPKR(-500);
      expect(result).toContain('500.00');
    });
  });

  describe('formatLiters', () => {
    it('should format volume in liters', () => {
      expect(formatLiters(1000)).toBe('1,000.00 L');
      expect(formatLiters(500.5)).toBe('500.50 L');
      expect(formatLiters(1234567.123)).toBe('1,234,567.123 L');
    });

    it('should handle string input', () => {
      expect(formatLiters('1000')).toBe('1,000.00 L');
    });
  });

  describe('validatePakistaniPhone', () => {
    it('should validate correct Pakistani phone numbers', () => {
      expect(validatePakistaniPhone('03001234567')).toBe(true);
      expect(validatePakistaniPhone('03459876543')).toBe(true);
      expect(validatePakistaniPhone('03121111111')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(validatePakistaniPhone('0300123456')).toBe(false); // Too short
      expect(validatePakistaniPhone('030012345678')).toBe(false); // Too long
      expect(validatePakistaniPhone('04001234567')).toBe(false); // Wrong prefix
      expect(validatePakistaniPhone('3001234567')).toBe(false); // Missing leading 0
      expect(validatePakistaniPhone('03-001234567')).toBe(false); // Has dash
    });
  });

  describe('validateCNIC', () => {
    it('should validate correct CNIC format', () => {
      expect(validateCNIC('42101-1234567-1')).toBe(true);
      expect(validateCNIC('12345-6789012-3')).toBe(true);
    });

    it('should reject invalid CNIC format', () => {
      expect(validateCNIC('421011234567')).toBe(false); // No dashes
      expect(validateCNIC('42101-123456-1')).toBe(false); // Wrong middle length
      expect(validateCNIC('4210-1234567-1')).toBe(false); // Wrong first length
      expect(validateCNIC('42101-1234567-12')).toBe(false); // Wrong last length
    });
  });

  describe('normalizeCNIC', () => {
    it('should remove dashes from CNIC', () => {
      expect(normalizeCNIC('42101-1234567-1')).toBe('4210112345671');
      expect(normalizeCNIC('12345-6789012-3')).toBe('1234567890123');
    });

    it('should handle already normalized CNIC', () => {
      expect(normalizeCNIC('4210112345671')).toBe('4210112345671');
    });
  });

  describe('formatCNIC', () => {
    it('should format normalized CNIC with dashes', () => {
      expect(formatCNIC('4210112345671')).toBe('42101-1234567-1');
      expect(formatCNIC('1234567890123')).toBe('12345-6789012-3');
    });

    it('should handle already formatted CNIC', () => {
      expect(formatCNIC('42101-1234567-1')).toBe('42101-1234567-1');
    });

    it('should return original if length is wrong', () => {
      expect(formatCNIC('123')).toBe('123');
      expect(formatCNIC('12345678901234')).toBe('12345678901234');
    });
  });

  describe('calculateVariancePercent', () => {
    it('should calculate positive variance', () => {
      expect(calculateVariancePercent(100, 110)).toBe(10);
      expect(calculateVariancePercent(1000, 1050)).toBe(5);
    });

    it('should calculate negative variance', () => {
      expect(calculateVariancePercent(100, 90)).toBe(-10);
      expect(calculateVariancePercent(1000, 950)).toBe(-5);
    });

    it('should handle zero expected value', () => {
      expect(calculateVariancePercent(0, 100)).toBe(0);
    });

    it('should handle exact match', () => {
      expect(calculateVariancePercent(100, 100)).toBe(0);
    });
  });

  describe('isVarianceExceeded', () => {
    it('should detect exceeded variance', () => {
      expect(isVarianceExceeded(100, 110, 5)).toBe(true); // 10% > 5%
      expect(isVarianceExceeded(100, 90, 5)).toBe(true); // -10% > 5%
    });

    it('should detect within threshold', () => {
      expect(isVarianceExceeded(100, 103, 5)).toBe(false); // 3% < 5%
      expect(isVarianceExceeded(100, 97, 5)).toBe(false); // -3% < 5%
    });

    it('should handle exact threshold', () => {
      expect(isVarianceExceeded(100, 105, 5)).toBe(false); // 5% = 5%
    });
  });

  describe('interpolateVolume', () => {
    const calibrationPoints = [
      { dipCm: 0, volumeLiters: 0 },
      { dipCm: 10, volumeLiters: 500 },
      { dipCm: 20, volumeLiters: 1000 },
      { dipCm: 30, volumeLiters: 1500 },
    ];

    it('should return exact match', () => {
      expect(interpolateVolume(10, calibrationPoints)).toBe(500);
      expect(interpolateVolume(20, calibrationPoints)).toBe(1000);
    });

    it('should interpolate between points', () => {
      expect(interpolateVolume(15, calibrationPoints)).toBe(750);
      expect(interpolateVolume(25, calibrationPoints)).toBe(1250);
    });

    it('should handle edge cases', () => {
      expect(interpolateVolume(0, calibrationPoints)).toBe(0);
      expect(interpolateVolume(30, calibrationPoints)).toBe(1500);
    });

    it('should extrapolate beyond range', () => {
      const result = interpolateVolume(35, calibrationPoints);
      expect(result).toBeGreaterThan(1500);
    });
  });

  describe('toDecimal', () => {
    it('should convert number to number', () => {
      expect(toDecimal(123.45)).toBe(123.45);
      expect(toDecimal(0)).toBe(0);
    });

    it('should convert string to number', () => {
      expect(toDecimal('123.45')).toBe(123.45);
      expect(toDecimal('0')).toBe(0);
    });
  });
});
