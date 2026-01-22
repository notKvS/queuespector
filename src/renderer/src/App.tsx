import { useState, useEffect } from 'react'
import './App.css'
import QueueList from './components/QueueList/QueueList'

declare global {
  interface Window {
    electronAPI: {
      getAllQueues: () => Promise<string[]>
      getCategoryQueueData: (queueName: string, jobType: 'waiting' | 'completed' | 'failed') => Promise<any[]>
    }
  }
}

function App() {
  const [queues, setQueues] = useState<string[]>([])
  const [selectedQueue, setSelectedQueue] = useState<string>('')
  const [queueData, setQueueData] = useState<any[]>([])
  const [jobType, setJobType] = useState<'waiting' | 'completed' | 'failed'>('waiting')

  const loadQueues = async () => {
    try {
      const queuesList = await window.electronAPI.getAllQueues()
      console.log('Loaded queues:', queuesList)
      setQueues(queuesList)
      if (queuesList.length > 0) {
        setSelectedQueue(queuesList[0])
      }
    } catch (error) {
      console.error('Error loading queues:', error)
    }
  }

  const loadQueueData = async () => {
    try {
      const data = await window.electronAPI.getCategoryQueueData(selectedQueue, jobType)
      setQueueData(data)
    } catch (error) {
      console.error('Error loading queue data:', error)
    }
  }

  useEffect(() => {

    console.log('Window object:', window)
    loadQueues()
  }, [])

  useEffect(() => {
    // Load queue data when queue or job type changes
    if (selectedQueue) {
      // loadQueueData()
    }
  }, [selectedQueue, jobType])


  return (
    <QueueList queueList={queueData} />
  )
}

export default App