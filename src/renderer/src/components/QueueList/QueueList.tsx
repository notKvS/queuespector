function QueueList({ queueList }: { queueList: any[] }) {
  return (
    <div>asdasd
      {queueList.map((item, index) => (
        <div key={index}>{item.name}</div>
      ))}
    </div>
  )
}

export default QueueList