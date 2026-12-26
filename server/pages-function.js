// The Pages Function of the correction by the AI. Not deployed while the web trainer is retired:
// Pages only serves what is under pages/functions/.
import { handleEvaluate } from './evaluate.js'

export const onRequest = ({ request, env }) => handleEvaluate(request, env)
