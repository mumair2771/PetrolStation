# Testing Guide

## 🧪 Testing Infrastructure

### Framework
- **Vitest** - Fast unit test framework
- **React Testing Library** - Component testing
- **jsdom** - Browser environment simulation

### Configuration
- Config file: `vitest.config.ts`
- Setup file: `src/test/setup.ts`
- Coverage provider: v8

---

## 🚀 Running Tests

### Commands

```bash
# Run tests in watch mode (recommended for development)
npm test

# Run tests once (CI/CD)
npm test -- --run

# Run tests with UI
npm run test:ui

# Generate coverage report
npm run test:coverage
```

### Watch Mode Controls
- Press `a` to run all tests
- Press `f` to run only failed tests
- Press `p` to filter by filename
- Press `t` to filter by test name
- Press `q` to quit

---

## 📊 Current Test Coverage

### Summary
```
Test Files:  3 passed (3)
Tests:       61 passed (61)
Duration:    ~700ms
```

### By Module

#### 1. Utility Functions (28 tests)
**File**: `src/test/utils.test.ts`

**Coverage**:
- ✅ `formatPKR()` - Currency formatting
- ✅ `formatLiters()` - Volume formatting
- ✅ `validatePakistaniPhone()` - Phone validation
- ✅ `validateCNIC()` - CNIC validation
- ✅ `normalizeCNIC()` - CNIC normalization
- ✅ `formatCNIC()` - CNIC formatting
- ✅ `calculateVariancePercent()` - Variance calculation
- ✅ `isVarianceExceeded()` - Threshold checking
- ✅ `interpolateVolume()` - Calibration interpolation
- ✅ `toDecimal()` - Type conversion

**Test Cases**:
- Valid inputs
- Invalid inputs
- Edge cases (zero, negative, empty)
- String vs number inputs
- Boundary conditions

#### 2. Validation Schemas (23 tests)
**File**: `src/test/validations.test.ts`

**Coverage**:
- ✅ `pakistaniPhoneSchema` - Phone format validation
- ✅ `cnicSchema` - CNIC format validation
- ✅ `createFuelTypeSchema` - Fuel type validation
- ✅ `createStorageTankSchema` - Tank validation
- ✅ `createSaleSchema` - Sales validation
- ✅ `openShiftSchema` - Shift opening validation
- ✅ `closeShiftSchema` - Shift closing validation
- ✅ `createFuelPriceSchema` - Price validation

**Test Cases**:
- Valid data acceptance
- Invalid data rejection
- Required field validation
- Enum value validation
- UUID format validation
- Business rule validation (e.g., closing > opening meter)

#### 3. Business Logic (10 tests)
**File**: `src/test/price-resolver.test.ts`

**Coverage**:
- ✅ `resolveFuelPrice()` - Price resolution by date
- ✅ `getCurrentStock()` - Stock calculation from ledger
- ✅ `checkTankCapacity()` - Capacity validation

**Test Cases**:
- Price resolution with effective date
- Stock calculation from multiple ledger entries
- Capacity checks (sufficient/insufficient)
- Null/empty handling
- Error conditions

---

## 🎯 Test Examples

### Unit Test Example
```typescript
describe('formatPKR', () => {
  it('should format number as Pakistani Rupees', () => {
    expect(formatPKR(1000)).toContain('1,000.00');
    expect(formatPKR(289.50)).toContain('289.50');
  });

  it('should handle string input', () => {
    expect(formatPKR('1000')).toContain('1,000.00');
  });
});
```

### Validation Test Example
```typescript
describe('createSaleSchema', () => {
  it('should reject when closing meter <= opening meter', () => {
    const invalidData = {
      openingMeter: 1050,
      closingMeter: 1000,
      // ... other fields
    };
    expect(() => createSaleSchema.parse(invalidData)).toThrow();
  });
});
```

### Mock Test Example
```typescript
describe('resolveFuelPrice', () => {
  it('should resolve current price for fuel type', async () => {
    vi.mocked(prisma.fuelPrice.findFirst).mockResolvedValue({
      id: 'price-123',
      price: 289.50,
    });

    const result = await resolveFuelPrice('station-123', 'fuel-123');
    
    expect(result).toEqual({
      id: 'price-123',
      price: 289.50,
    });
  });
});
```

---

## 📝 Writing New Tests

### Test File Structure
```typescript
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { functionToTest } from '@/lib/module';

describe('Module Name', () => {
  describe('functionToTest', () => {
    it('should do something', () => {
      // Arrange
      const input = 'test';
      
      // Act
      const result = functionToTest(input);
      
      // Assert
      expect(result).toBe('expected');
    });
  });
});
```

### Best Practices

1. **Descriptive Test Names**
   ```typescript
   // ✅ Good
   it('should reject negative capacity')
   
   // ❌ Bad
   it('test1')
   ```

2. **Arrange-Act-Assert Pattern**
   ```typescript
   it('should calculate variance correctly', () => {
     // Arrange
     const expected = 100;
     const actual = 110;
     
     // Act
     const result = calculateVariancePercent(expected, actual);
     
     // Assert
     expect(result).toBe(10);
   });
   ```

3. **Test One Thing**
   ```typescript
   // ✅ Good - tests one scenario
   it('should return null when price not found', async () => {
     vi.mocked(prisma.fuelPrice.findFirst).mockResolvedValue(null);
     const result = await resolveFuelPrice('station', 'fuel');
     expect(result).toBeNull();
   });
   ```

4. **Use Mocks for External Dependencies**
   ```typescript
   vi.mock('@/lib/prisma', () => ({
     prisma: {
       fuelPrice: {
         findFirst: vi.fn(),
       },
     },
   }));
   ```

---

## 🔍 Testing Checklist

### Before Committing
- [ ] All tests pass (`npm test -- --run`)
- [ ] No console errors or warnings
- [ ] New code has corresponding tests
- [ ] Edge cases covered
- [ ] Error conditions tested

### Test Coverage Goals
- [ ] Utilities: 100% ✅
- [ ] Validations: 100% ✅
- [ ] Business Logic: 100% ✅
- [ ] API Endpoints: 0% ⏳ (TODO)
- [ ] UI Components: 0% ⏳ (TODO)

---

## 🚧 TODO: Integration Tests

### API Endpoint Tests (Planned)
```typescript
describe('POST /api/sales', () => {
  it('should create sale and update stock ledger', async () => {
    // Test with mock database
    // Verify transaction atomicity
    // Check idempotency
  });
  
  it('should reject sale when stock insufficient', async () => {
    // Test error handling
  });
});
```

### Component Tests (Planned)
```typescript
describe('FuelTypesPage', () => {
  it('should display list of fuel types', () => {
    // Test rendering
    // Test user interactions
  });
});
```

---

## 🐛 Debugging Tests

### Common Issues

1. **Import Errors**
   ```
   Error: Cannot find module '@/lib/utils'
   ```
   **Fix**: Check `vitest.config.ts` path aliases

2. **Mock Not Working**
   ```
   Error: prisma.fuelPrice.findFirst is not a function
   ```
   **Fix**: Ensure `vi.mock()` is called before imports

3. **Async Tests Timing Out**
   ```
   Error: Test timeout
   ```
   **Fix**: Add `await` to async calls, increase timeout if needed

### Debug Mode
```bash
# Run specific test file
npm test src/test/utils.test.ts

# Run specific test
npm test -t "should format number"

# Debug with Node inspector
node --inspect-brk node_modules/.bin/vitest
```

---

## 📈 Coverage Report

### Generate HTML Report
```bash
npm run test:coverage
```

Open `coverage/index.html` in browser to view detailed coverage.

### Coverage Thresholds (Recommended)
```typescript
// vitest.config.ts
coverage: {
  lines: 80,
  functions: 80,
  branches: 75,
  statements: 80,
}
```

---

## 🎓 Testing Resources

### Documentation
- [Vitest Docs](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)

### Useful Matchers
```typescript
// Equality
expect(value).toBe(expected)
expect(value).toEqual(expected)

// Truthiness
expect(value).toBeTruthy()
expect(value).toBeFalsy()
expect(value).toBeNull()

// Numbers
expect(value).toBeGreaterThan(3)
expect(value).toBeLessThan(5)
expect(value).toBeCloseTo(0.3)

// Strings
expect(string).toContain('substring')
expect(string).toMatch(/regex/)

// Arrays
expect(array).toHaveLength(3)
expect(array).toContain(item)

// Objects
expect(object).toHaveProperty('key')
expect(object).toMatchObject({ key: 'value' })

// Async
await expect(promise).resolves.toBe(value)
await expect(promise).rejects.toThrow()
```

---

## ✅ Test Quality Standards

### Code Coverage
- **Minimum**: 80% line coverage
- **Target**: 90%+ for critical business logic
- **Current**: 100% for tested modules

### Test Characteristics
- ✅ Fast (< 1 second per test)
- ✅ Isolated (no dependencies between tests)
- ✅ Repeatable (same result every time)
- ✅ Self-validating (pass/fail, no manual checking)
- ✅ Timely (written with or before code)

---

## 🚀 CI/CD Integration

### GitHub Actions Example
```yaml
name: Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm test -- --run
      - run: npm run test:coverage
```

---

**Last Updated**: 2025-10-15  
**Test Suite Version**: 1.0.0  
**Total Tests**: 61 passing
