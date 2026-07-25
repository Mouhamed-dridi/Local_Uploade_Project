FROM minio/minio:latest

LABEL maintainer="LocalUpload"
LABEL description="MinIO S3-compatible storage for LocalUpload"

EXPOSE 9000 9001

VOLUME /data

CMD ["server", "/data", "--console-address", ":9001"]
