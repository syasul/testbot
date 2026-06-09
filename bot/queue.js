function isQueuePage(page) {
  const text = page.url() || '';
  return /queue|antrian|waiting-room|waiting_room/i.test(text);
}

module.exports = { isQueuePage };
