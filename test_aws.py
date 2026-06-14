import boto3
import os
from dotenv import load_dotenv

load_dotenv()

def test_s3_connection():
    try:
        s3 = boto3.client(
            's3',
            aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY'),
            region_name=os.environ.get('AWS_REGION')
        )
        bucket_name = os.environ.get('S3_BUCKET_NAME', 'resumevault-sah')
        
        print(f"Testing connection to S3 bucket: {bucket_name}")
        response = s3.list_objects_v2(Bucket=bucket_name, MaxKeys=5)
        
        print("Successfully connected to AWS S3!")
        
        if 'Contents' in response:
            print(f"Found {len(response['Contents'])} files in the bucket.")
            for item in response['Contents']:
                print(f" - {item['Key']}")
        else:
            print("Bucket is empty but accessible.")
            
    except Exception as e:
        print("Error connecting to AWS:", str(e))

if __name__ == "__main__":
    test_s3_connection()
