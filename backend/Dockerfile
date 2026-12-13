FROM eclipse-temurin:21-jdk AS build

WORKDIR /app

COPY backend/.mvn .mvn
COPY backend/mvnw backend/pom.xml ./

RUN chmod +x mvnw
RUN ./mvnw -B dependency:go-offline

COPY backend/src src

RUN ./mvnw -B clean package -Dmaven.test.skip=true

FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar
COPY ml/data/historico_financeiro.csv /app/data/historico_financeiro.csv

ENV DATASET_PATH=/app/data/historico_financeiro.csv
COPY ml/data/historico_financeiro.csv /app/data/historico_financeiro.csv

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]