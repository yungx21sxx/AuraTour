import type { AleanImportEvent } from '#shared/types/admin/alean-import';
import { aleanImportService } from '#server/service/alean-import.service';

export default defineEventHandler((event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (payload: AleanImportEvent) => {
        if (closed) {
          return;
        }

        controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
      };

      const onClose = () => {
        if (closed) {
          return;
        }

        closed = true;
        clearInterval(heartbeatTimer);
        unsubscribe();
        event.node.req.off?.('close', onClose);
        controller.close();
      };

      const unsubscribe = aleanImportService.subscribe(send);
      const heartbeatTimer = setInterval(() => {
        send({
          type: 'heartbeat',
          payload: {
            timestamp: new Date().toISOString(),
          },
        });
      }, 15000);

      cleanup = onClose;

      send({
        type: 'snapshot',
        payload: aleanImportService.getSnapshot(),
      });

      event.node.req.on('close', onClose);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
});
