import { handleEvaluate } from '../../../server/evaluate.js'

export const onRequest = ({ request, env }) => handleEvaluate(request, env)
