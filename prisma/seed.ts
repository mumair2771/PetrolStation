import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create Organization
  const organization = await prisma.organization.create({
    data: {
      name: 'Demo Petrol Station Group',
      ownerUserId: 'temp-id', // Will be updated after creating owner
    },
  });

  console.log('✅ Organization created:', organization.name);

  // Create Station
  const station = await prisma.station.create({
    data: {
      organizationId: organization.id,
      name: 'Main Station - Karachi',
      address: 'Shahrah-e-Faisal, Karachi, Pakistan',
      isActive: true,
    },
  });

  console.log('✅ Station created:', station.name);

  // Create Station Settings
  await prisma.stationSettings.create({
    data: {
      stationId: station.id,
      lowStockLiters: 500,
      variancePercentThreshold: 2.0,
      shiftVariancePkrThreshold: 500,
      businessDayStart: '00:00',
    },
  });

  console.log('✅ Station settings created');

  // Create Users
  const passwordHash = await hash('password123', 12);

  const owner = await prisma.user.create({
    data: {
      organizationId: organization.id,
      stationId: station.id,
      email: 'owner@petrolstation.com',
      passwordHash,
      fullName: 'Ahmed Khan',
      phoneNumber: '03001234567',
      role: 'OWNER',
      isActive: true,
    },
  });

  // Update organization with owner
  await prisma.organization.update({
    where: { id: organization.id },
    data: { ownerUserId: owner.id },
  });

  const manager = await prisma.user.create({
    data: {
      organizationId: organization.id,
      stationId: station.id,
      email: 'manager@petrolstation.com',
      passwordHash,
      fullName: 'Bilal Ahmed',
      phoneNumber: '03009876543',
      role: 'MANAGER',
      isActive: true,
    },
  });

  const operator = await prisma.user.create({
    data: {
      organizationId: organization.id,
      stationId: station.id,
      email: 'operator@petrolstation.com',
      passwordHash,
      fullName: 'Hassan Ali',
      phoneNumber: '03001111111',
      role: 'OPERATOR',
      isActive: true,
    },
  });

  const accountant = await prisma.user.create({
    data: {
      organizationId: organization.id,
      stationId: station.id,
      email: 'accountant@petrolstation.com',
      passwordHash,
      fullName: 'Fatima Noor',
      phoneNumber: '03002222222',
      role: 'ACCOUNTANT',
      isActive: true,
    },
  });

  console.log('✅ Users created (Owner, Manager, Operator, Accountant)');

  // Create Fuel Types
  const petrol = await prisma.fuelType.create({
    data: {
      organizationId: organization.id,
      name: 'Petrol',
      code: 'PTL',
      unit: 'LITER',
      isActive: true,
    },
  });

  const diesel = await prisma.fuelType.create({
    data: {
      organizationId: organization.id,
      name: 'Diesel',
      code: 'DSL',
      unit: 'LITER',
      isActive: true,
    },
  });

  const hobc = await prisma.fuelType.create({
    data: {
      organizationId: organization.id,
      name: 'HOBC',
      code: 'HOBC',
      unit: 'LITER',
      isActive: true,
    },
  });

  console.log('✅ Fuel types created (Petrol, Diesel, HOBC)');

  // Create Storage Tanks
  const petrolTank = await prisma.storageTank.create({
    data: {
      stationId: station.id,
      fuelTypeId: petrol.id,
      tankNumber: 'T-001',
      capacityLiters: 10000,
      minimumThresholdLiters: 1000,
      installationDate: new Date('2020-01-15'),
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  const dieselTank = await prisma.storageTank.create({
    data: {
      stationId: station.id,
      fuelTypeId: diesel.id,
      tankNumber: 'T-002',
      capacityLiters: 15000,
      minimumThresholdLiters: 1500,
      installationDate: new Date('2020-01-15'),
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  const hobcTank = await prisma.storageTank.create({
    data: {
      stationId: station.id,
      fuelTypeId: hobc.id,
      tankNumber: 'T-003',
      capacityLiters: 8000,
      minimumThresholdLiters: 800,
      installationDate: new Date('2020-01-15'),
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  console.log('✅ Storage tanks created');

  // Create sample calibration points for petrol tank (dip to volume mapping)
  const calibrationData = [
    { dipCm: 0, volumeLiters: 0 },
    { dipCm: 10, volumeLiters: 500 },
    { dipCm: 20, volumeLiters: 1000 },
    { dipCm: 30, volumeLiters: 1500 },
    { dipCm: 40, volumeLiters: 2000 },
    { dipCm: 50, volumeLiters: 2500 },
    { dipCm: 60, volumeLiters: 3000 },
    { dipCm: 70, volumeLiters: 3500 },
    { dipCm: 80, volumeLiters: 4000 },
    { dipCm: 90, volumeLiters: 4500 },
    { dipCm: 100, volumeLiters: 5000 },
    { dipCm: 110, volumeLiters: 5500 },
    { dipCm: 120, volumeLiters: 6000 },
    { dipCm: 130, volumeLiters: 6500 },
    { dipCm: 140, volumeLiters: 7000 },
    { dipCm: 150, volumeLiters: 7500 },
    { dipCm: 160, volumeLiters: 8000 },
    { dipCm: 170, volumeLiters: 8500 },
    { dipCm: 180, volumeLiters: 9000 },
    { dipCm: 190, volumeLiters: 9500 },
    { dipCm: 200, volumeLiters: 10000 },
  ];

  for (const point of calibrationData) {
    await prisma.tankCalibrationPoint.create({
      data: {
        stationId: station.id,
        tankId: petrolTank.id,
        dipCm: point.dipCm,
        volumeLiters: point.volumeLiters,
      },
    });
  }

  console.log('✅ Tank calibration points created');

  // Create Pumps
  const pump1 = await prisma.pump.create({
    data: {
      stationId: station.id,
      pumpNumber: 'P-001',
      location: 'North Side',
      installationDate: new Date('2020-02-01'),
      isActive: true,
    },
  });

  const pump2 = await prisma.pump.create({
    data: {
      stationId: station.id,
      pumpNumber: 'P-002',
      location: 'South Side',
      installationDate: new Date('2020-02-01'),
      isActive: true,
    },
  });

  console.log('✅ Pumps created');

  // Create Nozzles
  await prisma.nozzle.create({
    data: {
      stationId: station.id,
      pumpId: pump1.id,
      fuelTypeId: petrol.id,
      tankId: petrolTank.id,
      nozzleNumber: 'N-001',
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  await prisma.nozzle.create({
    data: {
      stationId: station.id,
      pumpId: pump1.id,
      fuelTypeId: diesel.id,
      tankId: dieselTank.id,
      nozzleNumber: 'N-002',
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  await prisma.nozzle.create({
    data: {
      stationId: station.id,
      pumpId: pump2.id,
      fuelTypeId: petrol.id,
      tankId: petrolTank.id,
      nozzleNumber: 'N-003',
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  await prisma.nozzle.create({
    data: {
      stationId: station.id,
      pumpId: pump2.id,
      fuelTypeId: hobc.id,
      tankId: hobcTank.id,
      nozzleNumber: 'N-004',
      lastCalibrationDate: new Date('2024-01-01'),
      isActive: true,
    },
  });

  console.log('✅ Nozzles created');

  // Create Supplier
  const supplier = await prisma.supplier.create({
    data: {
      organizationId: organization.id,
      name: 'PSO - Pakistan State Oil',
      companyType: 'OMC',
      contactPerson: 'Muhammad Tariq',
      phoneNumber: '02199220000',
      email: 'contact@pso.com.pk',
      address: 'PSO House, Karachi',
      ntnNumber: '0725314',
      strnNumber: '1234567890123',
      creditDays: 30,
      isActive: true,
    },
  });

  console.log('✅ Supplier created');

  // Create Fuel Prices
  await prisma.fuelPrice.create({
    data: {
      stationId: station.id,
      fuelTypeId: petrol.id,
      price: 289.50,
      effectiveAt: new Date('2024-10-01'),
      reason: 'OGRA Notification',
      sourceRef: 'OGRA-2024-10-01',
      createdBy: owner.id,
    },
  });

  await prisma.fuelPrice.create({
    data: {
      stationId: station.id,
      fuelTypeId: diesel.id,
      price: 305.24,
      effectiveAt: new Date('2024-10-01'),
      reason: 'OGRA Notification',
      sourceRef: 'OGRA-2024-10-01',
      createdBy: owner.id,
    },
  });

  await prisma.fuelPrice.create({
    data: {
      stationId: station.id,
      fuelTypeId: hobc.id,
      price: 295.75,
      effectiveAt: new Date('2024-10-01'),
      reason: 'OGRA Notification',
      sourceRef: 'OGRA-2024-10-01',
      createdBy: owner.id,
    },
  });

  console.log('✅ Fuel prices created');

  // Create initial stock via purchase
  const initialPurchase = await prisma.fuelPurchase.create({
    data: {
      stationId: station.id,
      purchaseDate: new Date('2024-10-01'),
      supplierId: supplier.id,
      tankId: petrolTank.id,
      fuelTypeId: petrol.id,
      quantityOrdered: 5000,
      quantityReceived: 5000,
      ratePerLiter: 285.00,
      totalAmount: 1425000,
      invoiceNumber: 'PSO-2024-001',
      deliveryNoteNumber: 'DN-001',
      vehicleNumber: 'KHI-1234',
      driverName: 'Ali Raza',
      driverCnic: '42101-1234567-1',
      varianceLiters: 0,
      paymentStatus: 'PENDING',
      paymentDueDate: new Date('2024-10-31'),
      createdBy: manager.id,
      approvedBy: owner.id,
      status: 'APPROVED',
    },
  });

  // Add to stock ledger
  await prisma.stockLedger.create({
    data: {
      stationId: station.id,
      tankId: petrolTank.id,
      fuelTypeId: petrol.id,
      sourceType: 'PURCHASE',
      sourceId: initialPurchase.id,
      quantityLiters: 5000,
      unitPrice: 285.00,
      occurredAt: new Date('2024-10-01'),
      createdBy: manager.id,
    },
  });

  console.log('✅ Initial purchase and stock ledger entry created');

  // Get all nozzles for dispensing logs
  const nozzles = await prisma.nozzle.findMany({
    where: { stationId: station.id },
    include: { fuelType: true },
  });

  // Create a shift for today
  const today = new Date();
  today.setHours(8, 0, 0, 0);
  
  const shift = await prisma.shift.create({
    data: {
      stationId: station.id,
      operatorId: operator.id,
      shiftType: 'MORNING',
      shiftDate: today,
      startTime: today,
      openingCash: 5000,
      status: 'OPEN',
    },
  });

  console.log('✅ Shift created');

  // Create sample nozzle dispensing logs (completed transactions)
  const dispensingLogs = [];
  const now = new Date();
  
  // Generate 20 completed transactions throughout the day
  for (let i = 0; i < 20; i++) {
    const nozzle = nozzles[i % nozzles.length];
    const startTime = new Date(now);
    startTime.setHours(8 + Math.floor(i / 2), (i % 2) * 30, 0, 0);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(startTime.getMinutes() + Math.floor(Math.random() * 5) + 2);
    
    const startReading = 10000 + (i * 50);
    const litersDispensed = Math.floor(Math.random() * 40) + 10; // 10-50 liters
    const endReading = startReading + litersDispensed;
    
    const pricePerLiter = nozzle.fuelType.code === 'PTL' ? 289.50 : 
                          nozzle.fuelType.code === 'DSL' ? 305.24 : 295.75;
    const totalAmount = litersDispensed * pricePerLiter;
    
    const paymentMethods = ['CASH', 'CARD', 'JAZZCASH', 'EASYPAISA'];
    const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
    
    const log = await prisma.nozzleDispensingLog.create({
      data: {
        stationId: station.id,
        nozzleId: nozzle.id,
        pumpId: nozzle.pumpId,
        fuelTypeId: nozzle.fuelTypeId,
        shiftId: shift.id,
        operatorId: operator.id,
        startTime,
        endTime,
        startMeterReading: startReading.toString(),
        endMeterReading: endReading.toString(),
        litersDispensed: litersDispensed.toString(),
        pricePerLiter: pricePerLiter.toString(),
        totalAmount: totalAmount.toString(),
        status: 'COMPLETED',
        paymentMethod: paymentMethod as any,
        customerReference: i % 3 === 0 ? `CUST-${1000 + i}` : null,
      },
    });
    
    dispensingLogs.push(log);
  }

  console.log(`✅ Created ${dispensingLogs.length} completed dispensing logs`);

  // Create 2 in-progress dispensing logs
  const activeNozzle1 = nozzles[0];
  const activeNozzle2 = nozzles[2];
  
  const activeStartTime1 = new Date();
  activeStartTime1.setMinutes(activeStartTime1.getMinutes() - 2);
  
  await prisma.nozzleDispensingLog.create({
    data: {
      stationId: station.id,
      nozzleId: activeNozzle1.id,
      pumpId: activeNozzle1.pumpId,
      fuelTypeId: activeNozzle1.fuelTypeId,
      shiftId: shift.id,
      operatorId: operator.id,
      startTime: activeStartTime1,
      startMeterReading: '10500.00',
      pricePerLiter: '289.50',
      status: 'IN_PROGRESS',
    },
  });

  const activeStartTime2 = new Date();
  activeStartTime2.setMinutes(activeStartTime2.getMinutes() - 1);
  
  await prisma.nozzleDispensingLog.create({
    data: {
      stationId: station.id,
      nozzleId: activeNozzle2.id,
      pumpId: activeNozzle2.pumpId,
      fuelTypeId: activeNozzle2.fuelTypeId,
      shiftId: shift.id,
      operatorId: operator.id,
      startTime: activeStartTime2,
      startMeterReading: '10300.00',
      pricePerLiter: '289.50',
      status: 'IN_PROGRESS',
    },
  });

  // Update nozzle statuses
  await prisma.nozzle.update({
    where: { id: activeNozzle1.id },
    data: { currentStatus: 'ACTIVE' },
  });

  await prisma.nozzle.update({
    where: { id: activeNozzle2.id },
    data: { currentStatus: 'ACTIVE' },
  });

  console.log('✅ Created 2 active dispensing logs and updated nozzle statuses');

  console.log('✅ Skipping sales transactions (using nozzle dispensing logs instead)');

  console.log('\n🎉 Seed completed successfully!');
  console.log('\n📊 Demo Data Summary:');
  console.log('- 1 Organization');
  console.log('- 1 Station (Main Station - Karachi)');
  console.log('- 4 Users (Owner, Manager, Operator, Accountant)');
  console.log('- 3 Fuel Types (Petrol, Diesel, HOBC)');
  console.log('- 3 Storage Tanks');
  console.log('- 2 Pumps (P-001, P-002)');
  console.log('- 4 Nozzles (N-001 to N-004)');
  console.log('- 20 Completed Dispensing Logs');
  console.log('- 2 Active Dispensing Logs (In Progress)');
  console.log('- 15 Sales Records');
  console.log('- 1 Active Shift');
  console.log('\n📧 Login credentials:');
  console.log('Owner: owner@petrolstation.com / password123');
  console.log('Manager: manager@petrolstation.com / password123');
  console.log('Operator: operator@petrolstation.com / password123');
  console.log('Accountant: accountant@petrolstation.com / password123');
  console.log('\n💡 Tip: You can flush this data later by running: npx prisma migrate reset');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
