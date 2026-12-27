import { useParams } from 'react-router'
import { ExerciseHistoryContainer } from '../components/history/ExerciseHistoryContainer'

export function ExerciseHistoryPage() {
  const { exerciseId } = useParams()
  return <ExerciseHistoryContainer key={exerciseId} exerciseId={Number(exerciseId)} />
}
