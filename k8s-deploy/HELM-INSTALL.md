# k0s Helm Deployment Guide

## Prerequisites

- k0s cluster running
- Helm 3 installed
- kubectl configured to connect to k0s
- Traefik ingress controller enabled (default in k0s)

## Step 1: Enable Traefik (if not enabled)

```bash
# Check if Traefik is running
kubectl get pods -n kube-system | grep traefik

# If not, enable it in k0s config
sudo k0s config create --enable-worker > k0s.yaml
# Edit k0s.yaml to enable Traefik, then:
sudo k0s stop
sudo k0s start -c k0s.yaml
```

## Step 2: Add Local DNS Entry

Add this line to `/etc/hosts` on your machine:

```
<MASTER_IP> localupload.local
```

Replace `<MASTER_IP>` with your k0s master node IP.

## Step 3: Install the Helm Chart

```bash
cd k8s-deploy

# Dry run to check templates
helm install localupload . --dry-run

# Install the chart
helm install localupload . --namespace localupload --create-namespace
```

## Step 4: Verify Deployment

```bash
# Check all pods are running
kubectl get pods -n localupload

# Check services
kubectl get svc -n localupload

# Check ingress
kubectl get ingress -n localupload

# Check PVCs
kubectl get pvc -n localupload

# Watch pods until all are Ready
kubectl get pods -n localupload -w
```

## Step 5: Test the Application

```bash
# Health check
curl http://localupload.local:5000/

# Login
curl -s -X POST http://localupload.local/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Open in browser
# http://localupload.local
```

## Useful Commands

```bash
# View logs
kubectl logs -n localupload deployment/backend
kubectl logs -n localupload deployment/mongo
kubectl logs -n localupload deployment/minio
kubectl logs -n localupload deployment/frontend

# Exec into a pod
kubectl exec -it -n localupload deployment/backend -- sh

# Scale backend
kubectl scale deployment backend --replicas=3 -n localupload

# Upgrade chart
helm upgrade localupload . -n localupload

# Uninstall
helm uninstall localupload -n localupload

# Delete PVCs (if you want to reset data)
kubectl delete pvc --all -n localupload
```

## File Structure

```
k8s-deploy/
├── Chart.yaml
├── values.yaml
├── templates/
│   ├── namespace.yaml
│   ├── mongo-pvc.yaml
│   ├── mongo-deployment.yaml
│   ├── mongo-service.yaml
│   ├── minio-pvc.yaml
│   ├── minio-deployment.yaml
│   ├── minio-service.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── frontend-deployment.yaml
│   ├── frontend-service.yaml
│   └── ingress.yaml
└── HELM-INSTALL.md
```

## Default Credentials

| Service | Username | Password |
|---------|----------|----------|
| Admin | `admin` | `admin123` |
| MinIO Console | `minioadmin` | `minioadmin` |

## Architecture

```
Internet --> Traefik Ingress --> frontend:80 (nginx) --> backend:5000 --> mongo:27017
                                                                      --> minio:9000
```
