export type BusinessHours = {
  monday: string;
  tuesday: string;
  wednesday: string;
  thursday: string;
  friday: string;
  saturday: string;
  sunday: string;
};

export type BusinessSettings = {
  id: string;
  businessName: string;
  industry: string;
  description: string;
  phone: string;
  email: string;
  website: string;
  location: string;
  timezone: string;
  hours: BusinessHours;
  receptionistName: string;
  greeting: string;
  instructions: string;
  qualificationServices: string[];
  qualificationQuestions: string[];
  updatedAt: string;
};

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  id: "demo-brightsmile",
  businessName: "BrightSmile Dental Clinic",
  industry: "Dental clinic",
  description: "A modern dental clinic focused on comfortable, accessible care.",
  phone: "+91 98765 43210",
  email: "hello@brightsmile.example",
  website: "https://brightsmile.example",
  location: "Bengaluru, Karnataka",
  timezone: "Asia/Kolkata",
  hours: {
    monday: "9:00 AM – 7:00 PM",
    tuesday: "9:00 AM – 7:00 PM",
    wednesday: "9:00 AM – 7:00 PM",
    thursday: "9:00 AM – 7:00 PM",
    friday: "9:00 AM – 7:00 PM",
    saturday: "9:00 AM – 5:00 PM",
    sunday: "Closed",
  },
  receptionistName: "Atlas",
  greeting:
    "Hi! I’m Atlas, the clinic’s AI receptionist. I can answer questions, understand what you need, and help prepare an appointment. What can I help you with today?",
  instructions:
    "Be helpful, concise, and professional. Qualify the visitor before capturing a lead. Never invent pricing, availability, medical advice, or policies.",
  qualificationServices: [
    "Teeth cleaning",
    "Teeth whitening",
    "Dental consultation",
    "Braces consultation",
    "Dental implant consultation",
  ],
  qualificationQuestions: [
    "What service do you need?",
    "What is your preferred appointment time?",
    "What is the best phone number or email to reach you?",
  ],
  updatedAt: new Date(0).toISOString(),
};
