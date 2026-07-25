# Docker Commands Reference

## Build Images

```bash
# Build backend image
docker build -t moahmed101/local_uploade_back:backv2 ./backend

# Build frontend image
docker build -t local-uplade-front:latest ./frontend

# Build mongo image
docker build -t moahmed101/local_uploade_back:mongodb ./mongo

# Build minio image
docker build -t moahmed101/local_uploade_back:minio ./minio
```

## Tag & Push Images

```bash
# Tag an image for Docker Hub
docker tag moahmed101/local_uploade_back:backv2 moahmed101/local_uploade_back:backv2

# Push to Docker Hub
docker login
docker push moahmed101/local_uploade_back:backv2
```

## Stop Containers

```bash
# Stop a specific container
docker stop backend

# Stop all running containers
docker stop $(docker ps -q)
```

## Remove Containers

```bash
# Remove a specific container
docker rm backend

# Remove all stopped containers
docker rm $(docker ps -aq)
```

## Remove Images

```bash
# Remove a specific image
docker rmi moahmed101/local_uploade_back:backv2

# Remove all unused images
docker image prune -a
```

## Remove Volumes

```bash
# Remove a specific volume
docker volume rm mongo-data
docker volume rm minio-data

# Remove all unused volumes
docker volume prune
```

## Remove Networks

```bash
# Remove a specific network
docker network rm localupload-net

# Remove all unused networks
docker network prune
```

## View Logs

```bash
# View logs of a container
docker logs backend

# Follow logs in real-time
docker logs -f backend
```

## Exec Into Containers

```bash
# Open a shell inside a container
docker exec -it backend sh

# Run a command inside a container
docker exec -it backend node seed.js
```

## Clean Up Everything

```bash
# Remove all unused containers, networks, images, and volumes
docker system prune -a --volumes
```

## Docker Compose Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Rebuild and start
docker-compose up -d --build

# View logs
docker-compose logs -f

# View status
docker-compose ps
```
