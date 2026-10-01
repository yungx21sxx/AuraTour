export interface ListingPositionNeighbor {
  id: number;
  position: number;
  title: string;
}

export interface ListingPositionResponse {
  position: number;
  totalListings: number;
  score: number;
  neighbors: {
    above: ListingPositionNeighbor[];
    below: ListingPositionNeighbor[];
  };
}
