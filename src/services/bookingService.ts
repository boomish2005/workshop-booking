import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  where,
  writeBatch,
  orderBy,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { Workshop, Booking } from '../types';

const WORKSHOPS_COL = 'workshops';
const BOOKINGS_COL = 'bookings';

export const SEED_WORKSHOPS: Omit<Workshop, 'id'>[] = [
  {
    title: 'Robotics & Arduino Starter',
    date: '2026-12-31 10:00 AM',
    ageGroup: '8–12 yrs',
    minAge: 8,
    maxAge: 12,
    totalSeats: 10,
    seatsLeft: 1, // Last-seat protection test panna 1 vachirukkom
    description: 'Build and program your first mini robot with sensors and LEDs.',
  },
  {
    title: 'Creative Coding with Scratch',
    date: '2027-01-02 02:00 PM',
    ageGroup: '6–10 yrs',
    minAge: 6,
    maxAge: 10,
    totalSeats: 15,
    seatsLeft: 6,
    description: 'Create interactive stories, animations, and simple games.',
  },
  {
    title: '3D Design & Printing Lab',
    date: '2027-01-03 11:00 AM',
    ageGroup: '10–14 yrs',
    minAge: 10,
    maxAge: 14,
    totalSeats: 8,
    seatsLeft: 4,
    description: 'Design a custom keychain in CAD and watch it come to life.',
  },
];

export async function getWorkshops(): Promise<Workshop[]> {
  const snapshot = await getDocs(collection(db, WORKSHOPS_COL));
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Workshop, 'id'>) }));
}

export async function seedWorkshopsIfEmpty(): Promise<void> {
  const snapshot = await getDocs(collection(db, WORKSHOPS_COL));
  if (!snapshot.empty) return;

  const batch = writeBatch(db);
  SEED_WORKSHOPS.forEach((ws) => {
    const ref = doc(collection(db, WORKSHOPS_COL));
    batch.set(ref, ws);
  });
  await batch.commit();
}

export async function getBookings(): Promise<Booking[]> {
  const q = query(collection(db, BOOKINGS_COL), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }));
}

export async function bookWorkshopSeat(params: {
  workshopId: string;
  parentName: string;
  phone: string;
  childAge: number;
}): Promise<{ bookingId: string }> {
  const cleanPhone = params.phone.replace(/\D/g, '');
  if (cleanPhone.length !== 10) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }

  // Duplicate phone check for the same workshop
  const dupQuery = query(
    collection(db, BOOKINGS_COL),
    where('workshopId', '==', params.workshopId),
    where('phone', '==', cleanPhone)
  );
  const dupSnap = await getDocs(dupQuery);
  if (!dupSnap.empty) {
    throw new Error('This phone number is already registered for this workshop.');
  }

  const workshopRef = doc(db, WORKSHOPS_COL, params.workshopId);
  const bookingRef = doc(collection(db, BOOKINGS_COL));

  await runTransaction(db, async (transaction) => {
    const wsDoc = await transaction.get(workshopRef);
    if (!wsDoc.exists()) {
      throw new Error('Workshop not found.');
    }

    const wsData = wsDoc.data() as Omit<Workshop, 'id'>;

    if (wsData.seatsLeft <= 0) {
      throw new Error('Sorry! This workshop is completely full.');
    }

    if (params.childAge < wsData.minAge || params.childAge > wsData.maxAge) {
      throw new Error(
        `Child age must be between ${wsData.minAge} and ${wsData.maxAge} years for this workshop.`
      );
    }

    transaction.update(workshopRef, {
      seatsLeft: wsData.seatsLeft - 1,
    });

    transaction.set(bookingRef, {
      workshopId: params.workshopId,
      workshopTitle: wsData.title,
      parentName: params.parentName.trim(),
      phone: cleanPhone,
      childAge: params.childAge,
      createdAt: new Date().toISOString(),
    });
  });

  return { bookingId: bookingRef.id };
}