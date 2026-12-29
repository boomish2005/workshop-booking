export interface Workshop {
  id: string;
  title: string;
  date: string;
  ageGroup: string;
  minAge: number;
  maxAge: number;
  totalSeats: number;
  seatsLeft: number;
  description: string;
}

export interface Booking {
  id: string;
  workshopId: string;
  workshopTitle: string;
  parentName: string;
  phone: string;
  childAge: number;
  createdAt: string;
}