import type { CloseDatesDTO } from '#shared/types/dto/booking.dto';

export interface CloseDatesResponse extends CloseDatesDTO {
  id: number;
  roomName: string | null;
}
