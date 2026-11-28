# ---- Build stage ----
FROM eclipse-temurin:21-jdk-alpine AS build

WORKDIR /app

COPY Chat-Api/pom.xml .
COPY Chat-Api/src ./src
COPY Chat-Api/.mvn ./.mvn
COPY Chat-Api/mvnw .

RUN chmod +x mvnw && ./mvnw -B -DskipTests package

# ---- Run stage ----
FROM eclipse-temurin:21-jdk-alpine

VOLUME /tmp

COPY --from=build /app/target/*.jar app.jar

ENTRYPOINT ["java","-jar","/app.jar"]

EXPOSE 8000
