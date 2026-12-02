interface TravelerStory {
  destination: string;
  traveler: string;
  quote: string;
  photos: { file: string; alt: string; caption?: string }[];
}

// Each entry pairs the travelers’ approved words with their photographs.
export const travelerStories: TravelerStory[] = [];
