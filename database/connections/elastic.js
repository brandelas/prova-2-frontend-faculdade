import axios from 'axios'

/**
 * Cliente do Elasticsearch: a API dele é REST + JSON, então basta um axios.
 * O host é o alias elasticsearch_host da data-network (sem porta publicada no host).
 */
const elastic = axios.create({
    baseURL: process.env.ELASTIC_URL ?? 'http://elasticsearch_host:9200',
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000
})

export default elastic
