.PHONY: deploy lint

deploy:
	gcloud functions deploy gcbNotifier_r2 \
		--gen2 \
		--region us-central1 \
		--runtime nodejs24 \
		--entry-point gcbNotifier \
		--trigger-topic cloud-builds \
		--memory 256MB \
		--timeout 10s \
		--env-vars-file secrets.yaml

lint:
	npm ci
	npm run lint
